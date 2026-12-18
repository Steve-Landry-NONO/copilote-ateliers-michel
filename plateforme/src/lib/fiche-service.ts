import type { PrismaClient } from '@/generated/prisma/client'
import { ErreurMetier } from './acces'
import { calculerFiche } from './calcul/fiche'
import type { CategorieProduit, EntreeFiche, FicheCalculee, FournisseurCalcul, GammeCalcul, ParametresAtelier } from './calcul/types'
import { lireReleve, nettoyerDetails, trajetValide, verifierOuvrages, type ContexteReleve } from './releve-service'
import type { Session } from './session-jeton'

export type ActionFiche =
  | { action: 'calculer' }
  | { action: 'corriger'; nbPoseurs?: number | null; heures?: number | null; trajetMinutes?: number | null; deplacementCents?: number | null; remisePct?: number | null; commentaire?: string }
  | { action: 'valider' }
  | { action: 'rejeter'; commentaire?: string }

export async function parametresAtelier(db: PrismaClient, atelierId: string): Promise<ParametresAtelier> {
  const p = await db.parametres.findUniqueOrThrow({ where: { atelierId } })
  return {
    tauxHoraireCents: p.tauxHoraireCents, heuresParJour: p.heuresParJour, poseursParDefaut: p.poseursParDefaut, seuilTrajetMin: p.seuilTrajetMin,
    coutKmCents: p.coutKmCents, forfaitDeplacementPoseurJourCents: p.forfaitDeplacementPoseurJourCents, repasParHeureCents: p.repasParHeureCents,
    energiePct: p.energiePct, majAccesPct: p.majAccesPct, majCentrePct: p.majCentrePct, majDeposePct: p.majDeposePct, acomptePct: p.acomptePct,
    validiteJours: p.validiteJours, relanceJours: p.relanceJours.split(',').map(Number).filter((n) => n > 0),
    equipementCents: { aucun: 0, nacelle: p.equipementNacelleCents, echafaudage: p.equipementEchafaudageCents },
    habillageMlCents: p.habillageMlCents, placesVehicule: p.placesVehicule, grueCents: p.grueCents,
    plafondMajorationPct: p.plafondMajorationPct, surMesurePct: p.surMesurePct,
  }
}

export async function construireEntreeFiche(db: PrismaClient, s: Session, releveId: string, date: Date): Promise<EntreeFiche> {
  const { releve, ouvrages } = await lireReleve(db, s, releveId)
  const c: ContexteReleve = releve.contexte
  const [gammes, fournisseurs, options, params] = await Promise.all([
    db.gamme.findMany({ where: { atelierId: s.atelierId } }),
    db.fournisseur.findMany({ where: { atelierId: s.atelierId } }),
    db.option.findMany({ where: { atelierId: s.atelierId } }),
    parametresAtelier(db, s.atelierId),
  ])
  const parRef = new Map(gammes.map((g) => [g.ref, g]))
  const opts = new Map(options.map((o) => [o.id, o]))
  const lignes = ouvrages.map((o) => {
    const g = o.gammeRef ? parRef.get(o.gammeRef) : undefined
    let optionsCents = 0
    for (const id of o.optionsIds.split(',').filter(Boolean)) {
      const opt = opts.get(id)
      if (!opt) continue
      if (g && !opt.compatible.split(',').includes(g.categorie)) {
        throw new ErreurMetier('OPTION_INCOMPATIBLE', `Option « ${opt.libelle} » incompatible avec « ${o.designation} »`)
      }
      optionsCents += opt.supplementCents
    }
    const d = nettoyerDetails(o.details)
    optionsCents += d.optionsHtCents ?? 0
    return {
      gammeRef: o.gammeRef, designation: o.designation, quantite: o.quantite, largeurCm: o.largeurCm, hauteurCm: o.hauteurCm, optionsCents,
      surMesure: d.surMesure, prixIndicatifCents: d.prixIndicatifCents, tauxTva: d.tauxTva, uw: d.uw, sw: d.sw,
    }
  })
  return {
    lignes, params, date,
    gammes: new Map<string, GammeCalcul>(gammes.map((g) => [g.ref, {
      ref: g.ref, designation: g.designation, categorie: g.categorie as CategorieProduit, fournisseurId: g.fournisseurId,
      prixAchatM2Cents: g.prixAchatM2Cents, prixAchatMinCents: g.prixAchatMinCents, coefMarge: g.coefMarge, tempsPoseH: g.tempsPoseH,
      tauxHoraireCents: g.tauxHoraireCents, uw: g.uw, sw: g.sw, deltaR: g.deltaR, largeurStdCm: g.largeurStdCm, hauteurStdCm: g.hauteurStdCm, source: g.source,
    }])),
    fournisseurs: new Map<string, FournisseurCalcul>(fournisseurs.map((f) => [f.id, {
      id: f.id, nom: f.nom, accordActif: f.accordActif, remisePct: f.remisePct, finAccord: f.finAccord, interne: f.note === 'Fabrication interne',
    }])),
    contexte: {
      intervention: c.intervention, etage: c.etage, sansAscenseur: c.sansAscenseur, hyperCentre: c.hyperCentre, logementPlus2Ans: c.logementPlus2Ans,
      equipement: c.equipement, nbPoseurs: c.nbPoseurs, trajet: c.trajet, remiseCommercialePct: c.remiseCommercialePct,
      heuresCorrigees: c.heuresCorrigees, deplacementSaisiCents: c.deplacementSaisiCents,
      accesDifficile: c.accesDifficile, fraisAnnexesCents: c.fraisAnnexesCents, grue: c.grue, materielLourd: c.materielLourd,
      nbVehicules: c.nbVehicules, heuresPose: c.heuresPose, heuresDepose: c.heuresDepose, grandDeplacementCents: c.grandDeplacementCents,
    },
  }
}

export const BLOQUANT_CLIENT = 'Compléter le client et l’adresse.'
export const BLOQUANT_COTES = 'Vérifier les cotes et la quantité.'

/** Calcul complet : moteur + points bloquants propres au relevé (client, cotes). */
async function evaluer(db: PrismaClient, s: Session, releveId: string, date: Date) {
  const entree = await construireEntreeFiche(db, s, releveId, date)
  const { contact } = await lireReleve(db, s, releveId)
  const resultat = calculerFiche(entree)
  const duReleve: string[] = []
  if (!contact || !contact.nom.trim() || !contact.adresse.trim()) duReleve.push(BLOQUANT_CLIENT)
  if (!entree.lignes.length || resultat.alertes.some((a) => a.code === 'COTE_MANQUANTE' || a.code === 'REFERENCE_ABSENTE')) duReleve.push(BLOQUANT_COTES)
  resultat.bloquants = [...duReleve, ...resultat.bloquants]
  return { entree, resultat }
}

/** Résumé chiffré : calcule la fiche sans rien écrire (ni version, ni relevé). */
export async function simulerFiche(db: PrismaClient, s: Session, releveId: string, date: Date = new Date()): Promise<FicheCalculee> {
  return (await evaluer(db, s, releveId, date)).resultat
}

async function nouvelleVersion(db: PrismaClient, s: Session, releveId: string, date: Date, commentaire?: string) {
  const { entree, resultat } = await evaluer(db, s, releveId, date)
  const derniere = await db.fiche.findFirst({ where: { releveId }, orderBy: { version: 'desc' } })
  return db.fiche.create({ data: {
    releveId, version: (derniere?.version ?? 0) + 1, decision: 'EN_ATTENTE', commentaire,
    entree: { lignes: entree.lignes, contexte: entree.contexte } as object, resultat: resultat as unknown as object,
  } })
}

async function prochainNumero(db: PrismaClient, date: Date): Promise<string> {
  const prefixe = `DEV-${String(date.getFullYear()).slice(2)}${String(date.getMonth() + 1).padStart(2, '0')}-`
  const existants = await db.devis.findMany({ where: { numero: { startsWith: prefixe } }, select: { numero: true } })
  const max = existants.reduce((m, d) => Math.max(m, Number(d.numero.slice(prefixe.length)) || 0), 0)
  return `${prefixe}${String(max + 1).padStart(3, '0')}`
}

export async function actionFiche(db: PrismaClient, s: Session, releveId: string, a: ActionFiche, date: Date = new Date()) {
  const { releve, contact, ouvrages } = await lireReleve(db, s, releveId)
  if (a.action !== 'rejeter') verifierOuvrages(ouvrages)
  if (a.action === 'calculer') return nouvelleVersion(db, s, releveId, date, releve.contexte.commentaireInterne || undefined)

  if (a.action === 'corriger') {
    const c = releve.contexte
    const garde = (v: number | null | undefined) => (v === null || v === undefined || v === 0 ? undefined : v)
    const maj: Partial<ContexteReleve> = {}
    if (garde(a.nbPoseurs) !== undefined) maj.nbPoseurs = a.nbPoseurs!
    if (garde(a.heures) !== undefined) maj.heuresCorrigees = a.heures!
    if (garde(a.trajetMinutes) !== undefined) maj.trajet = trajetValide({ minutes: a.trajetMinutes!, km: c.trajet?.km ?? 0 })
    if (garde(a.deplacementCents) !== undefined) maj.deplacementSaisiCents = a.deplacementCents!
    if (a.remisePct !== undefined && a.remisePct !== null) maj.remiseCommercialePct = Math.min(Math.max(a.remisePct, 0), 50)
    await db.releve.update({ where: { id: releveId }, data: { contexte: { ...c, ...maj } as object } })
    return nouvelleVersion(db, s, releveId, date, a.commentaire)
  }

  const fiche = await db.fiche.findFirst({ where: { releveId }, orderBy: { version: 'desc' } })
  if (!fiche) throw new ErreurMetier('AUCUNE_FICHE', 'Calculez la fiche avant de la valider')
  if (fiche.decision !== 'EN_ATTENTE') throw new ErreurMetier('DEJA_DECIDEE', 'Cette version de la fiche est déjà décidée')

  if (a.action === 'rejeter') {
    return db.fiche.update({ where: { id: fiche.id }, data: { decision: 'REJETEE', commentaire: a.commentaire ?? fiche.commentaire, decideLe: date } })
  }

  // valider
  if (!contact) throw new ErreurMetier('CLIENT_INCOMPLET', 'Client manquant')
  if (releve.majLe > fiche.creeLe) throw new ErreurMetier('FICHE_PERIMEE', 'Le relevé a changé depuis le calcul : recalculez la fiche avant de la valider')
  const r = fiche.resultat as unknown as FicheCalculee
  if (!r.lignes.length) throw new ErreurMetier('FICHE_VIDE', 'Aucun ouvrage chiffré : complétez les références et les cotes')
  if (r.bloquants?.length) throw new ErreurMetier('POINTS_BLOQUANTS', `Corrigez les points bloquants : ${r.bloquants.join(' ')}`)
  const principal = [...r.tva].sort((x, y) => y.baseCents - x.baseCents)[0]?.taux ?? 0.1
  const validee = await db.fiche.update({ where: { id: fiche.id }, data: { decision: 'VALIDEE', decideLe: date } })
  const devis = await db.devis.create({ data: {
    atelierId: s.atelierId, numero: await prochainNumero(db, date), contactId: contact.id, ficheId: fiche.id, responsableId: contact.responsableId,
    statut: 'PRET', totalHtCents: r.totalHtCents, totalTtcCents: r.totalTtcCents, tauxTvaPrincipal: principal, creeLe: date,
  } })
  // Prix à confirmer : gammes signalées au catalogue et ouvrages sur mesure (prix indicatif).
  const surMesure = new Set(r.lignes.filter((l) => l.indicatif).map((l) => l.gammeRef))
  const aConfirmer = await db.gamme.findMany({ where: { atelierId: s.atelierId, ref: { in: r.lignes.map((l) => l.gammeRef) }, OR: [{ prixAConfirmer: true }, { ref: { in: [...surMesure] } }] } })
  for (const g of aConfirmer) {
    await db.demandePrix.create({ data: {
      atelierId: s.atelierId, devisId: devis.id, fournisseurId: g.fournisseurId, gammeRef: g.ref, designation: g.designation, demandeLe: date, delaiJours: 3, statut: 'ATTENTE',
    } })
  }
  return validee
}
