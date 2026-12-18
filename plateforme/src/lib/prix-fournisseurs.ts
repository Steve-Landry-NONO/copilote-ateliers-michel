import type { PrismaClient } from '@/generated/prisma/client'
import { ErreurMetier } from './acces'
import type { FicheCalculee } from './calcul/types'
import { chargerDevis, type RevisionDevis } from './devis-service'
import { parametresAtelier } from './fiche-service'
import { arrondirCents, pctDe } from './money'
import { listerDemandesPrix } from './reglages'
import type { Session } from './session-jeton'

const JOUR = 86_400_000
const debutJour = (d: Date) => { const f = new Date(d); f.setHours(0, 0, 0, 0); return f }
/** Nombre de jours calendaires écoulés de `a` à `b`. */
export const joursEntre = (a: Date, b: Date) => Math.round((debutJour(b).getTime() - debutJour(a).getTime()) / JOUR)

export const DECISION_REVISION = 'Nouvelle version requise, à renvoyer au client.'
export const DECISION_CONSERVE = 'Prix client conservé.'

/** Ligne du devis dont le prix fournisseur est à confirmer (une par demande de prix). */
export interface LigneAttente {
  demandeId: string; fournisseurId: string; fournisseur: string; famille: string; gammeRef: string; designation: string
  /** Référence affichée (« référence-largeur×hauteur » en mm, comme `ref8`). */
  reference: string
  quantite: number; puInitialCents: number; totalInitialCents: number; tauxTva: number
}

export interface ResultatConfirmation {
  nouveauHtCents: number; nouveauTtcCents: number; ttcInitialCents: number
  ecartHtCents: number; ecartTtcCents: number; ecartPct: number
  revision: boolean; decision: string
}

type DevisBase = { id: string; ficheId: string | null; totalHtCents: number; totalTtcCents: number; tauxTvaPrincipal: number; atelierId: string }

const reference = (ref: string, l?: number, h?: number) => (l && h ? `${ref}-${Math.round(l * 10)}×${Math.round(h * 10)}` : ref)

async function lireFiche(db: PrismaClient, ficheId: string | null) {
  if (!ficheId) return null
  const f = await db.fiche.findUnique({ where: { id: ficheId } })
  return f ? { fiche: f, resultat: f.resultat as unknown as FicheCalculee } : null
}

/** Lignes concernées par les demandes données : quantité et prix unitaire HT tirés de la fiche, sinon estimés depuis le catalogue. */
export async function lignesDemandes(db: PrismaClient, devis: DevisBase, demandes: { id: string; fournisseurId: string; gammeRef: string; designation: string }[]): Promise<LigneAttente[]> {
  if (!demandes.length) return []
  const [f, gammes, fournisseurs] = await Promise.all([
    lireFiche(db, devis.ficheId),
    db.gamme.findMany({ where: { atelierId: devis.atelierId, ref: { in: demandes.map((d) => d.gammeRef) } } }),
    db.fournisseur.findMany({ where: { atelierId: devis.atelierId } }),
  ])
  return demandes.map((d) => {
    const g = gammes.find((x) => x.ref === d.gammeRef)
    const lignes = f?.resultat.lignes.filter((l) => l.gammeRef === d.gammeRef) ?? []
    const base = { demandeId: d.id, fournisseurId: d.fournisseurId, fournisseur: fournisseurs.find((x) => x.id === d.fournisseurId)?.nom ?? '—', famille: g?.famille ?? d.designation, gammeRef: d.gammeRef, designation: d.designation }
    if (lignes.length) {
      const quantite = lignes.reduce((t, l) => t + l.quantite, 0)
      const totalInitialCents = lignes.reduce((t, l) => t + l.totalHtCents, 0)
      return { ...base, reference: reference(d.gammeRef, lignes[0].largeurCm, lignes[0].hauteurCm), quantite, totalInitialCents, puInitialCents: Math.round(totalInitialCents / quantite), tauxTva: lignes[0].tauxTva }
    }
    // Devis sans fiche de calcul (historique) : une unité, prix de vente catalogue aux cotes standard.
    const pu = g ? arrondirCents(g.prixAchatM2Cents * ((g.largeurStdCm * g.hauteurStdCm) / 10000) * g.coefMarge) : 0
    return { ...base, reference: reference(d.gammeRef, g?.largeurStdCm, g?.hauteurStdCm), quantite: 1, puInitialCents: pu, totalInitialCents: pu, tauxTva: devis.tauxTvaPrincipal }
  })
}

/** Applique des prix unitaires HT confirmés aux lignes de la fiche (écart porté sur les fournitures, la TVA du taux concerné et l'acompte). */
export function ajusterFiche(fiche: FicheCalculee, prix: Map<string, number>, acomptePct: number, mention?: string): FicheCalculee {
  const lignes = fiche.lignes.map((l) => (prix.has(l.gammeRef) ? { ...l, puHtCents: prix.get(l.gammeRef)!, totalHtCents: prix.get(l.gammeRef)! * l.quantite } : l))
  const tva = fiche.tva.map((t) => ({ ...t }))
  let ecart = 0
  lignes.forEach((l, i) => {
    const d = l.totalHtCents - fiche.lignes[i].totalHtCents
    if (!d) return
    ecart += d
    const t = tva.find((x) => x.taux === l.tauxTva) ?? (tva.push({ taux: l.tauxTva, baseCents: 0, montantCents: 0 }), tva[tva.length - 1])
    t.baseCents += d
  })
  for (const t of tva) t.montantCents = arrondirCents(t.baseCents * t.taux)
  const totalHtCents = fiche.totalHtCents + ecart
  const totalTvaCents = tva.reduce((s, t) => s + t.montantCents, 0)
  const totalTtcCents = totalHtCents + totalTvaCents
  return {
    ...fiche, lignes, tva, fournituresCents: fiche.fournituresCents + ecart, totalHtCents, totalTvaCents, totalTtcCents,
    acompteCents: pctDe(totalTtcCents, acomptePct), sources: mention ? [...fiche.sources, mention] : fiche.sources,
  }
}

/** Calcul serveur de `reprice8` / `decision` : nouveaux totaux, écart TTC et décision de révision. */
export function calculerConfirmation(
  devis: { totalHtCents: number; totalTtcCents: number }, lignes: LigneAttente[], prix: Record<string, number>,
  seuils: { seuilRevisionPct: number; seuilRevisionHtCents: number }, fiche?: { resultat: FicheCalculee; acomptePct: number } | null,
): { resultat: ResultatConfirmation; fiche: FicheCalculee | null } {
  let ecartHtCents = 0
  let ecartTtcCents = 0
  let ajustee: FicheCalculee | null = null
  const modifies = lignes.filter((l) => prix[l.demandeId] !== l.puInitialCents)
  if (fiche && fiche.resultat.lignes.some((l) => lignes.some((x) => x.gammeRef === l.gammeRef))) {
    ajustee = ajusterFiche(fiche.resultat, new Map(modifies.map((l) => [l.gammeRef, prix[l.demandeId]])), fiche.acomptePct)
    ecartHtCents = ajustee.totalHtCents - fiche.resultat.totalHtCents
    ecartTtcCents = ajustee.totalTtcCents - fiche.resultat.totalTtcCents
  } else {
    for (const l of modifies) {
      const d = prix[l.demandeId] * l.quantite - l.totalInitialCents
      ecartHtCents += d
      ecartTtcCents += arrondirCents(d * (1 + l.tauxTva))
    }
  }
  const ttc = devis.totalTtcCents
  const revision = ecartTtcCents > 0 && (ecartTtcCents > (seuils.seuilRevisionPct * ttc) / 100 || ecartHtCents > seuils.seuilRevisionHtCents)
  return {
    resultat: {
      nouveauHtCents: devis.totalHtCents + ecartHtCents, nouveauTtcCents: ttc + ecartTtcCents, ttcInitialCents: ttc,
      ecartHtCents, ecartTtcCents, ecartPct: ttc ? Math.round((10000 * ecartTtcCents) / ttc) / 100 : 0,
      revision, decision: revision ? DECISION_REVISION : DECISION_CONSERVE,
    },
    fiche: ajustee,
  }
}

function verifierPrix(lignes: LigneAttente[], prix: Record<string, unknown>, complet: boolean): Record<string, number> | null {
  const res: Record<string, number> = {}
  for (const l of lignes) {
    const v = prix[l.demandeId]
    if (v === undefined || v === null || v === '') { if (complet) throw new ErreurMetier('PRIX_INVALIDE', 'Chaque prix doit être supérieur à zéro.'); return null }
    if (typeof v !== 'number' || !Number.isInteger(v) || v <= 0) throw new ErreurMetier('PRIX_INVALIDE', 'Chaque prix doit être supérieur à zéro.')
    res[l.demandeId] = v
  }
  return res
}

async function contexteConfirmation(db: PrismaClient, s: Session, devisId: string, date: Date) {
  const { devis, contact } = await chargerDevis(db, s, devisId, date)
  const demandes = await db.demandePrix.findMany({ where: { devisId, statut: 'ATTENTE' }, orderBy: { demandeLe: 'asc' } })
  const [lignes, p, f] = await Promise.all([lignesDemandes(db, devis, demandes), db.parametres.findUniqueOrThrow({ where: { atelierId: s.atelierId } }), lireFiche(db, devis.ficheId)])
  const acomptePct = (await parametresAtelier(db, s.atelierId)).acomptePct
  return { devis, contact, lignes, seuils: { seuilRevisionPct: p.seuilRevisionPct, seuilRevisionHtCents: p.seuilRevisionHtCents }, fiche: f ? { ...f, acomptePct } : null }
}

/** Aperçu sans écriture : lignes en attente et, si tous les prix sont saisis, le résultat calculé par le serveur. */
export async function apercuConfirmation(db: PrismaClient, s: Session, devisId: string, prix: Record<string, unknown>, date: Date = new Date()) {
  const c = await contexteConfirmation(db, s, devisId, date)
  const saisis = verifierPrix(c.lignes, prix, false)
  return {
    devis: { id: c.devis.id, numero: c.devis.numero, version: c.devis.version, client: `${c.contact.prenom} ${c.contact.nom}`, contactId: c.contact.id },
    lignes: c.lignes,
    resultat: saisis && c.lignes.length ? calculerConfirmation(c.devis, c.lignes, saisis, c.seuils, c.fiche).resultat : null,
  }
}

/** `resolvePrice` : confirme les prix ; au-delà du seuil, le devis passe en version N+1 à renvoyer (l'ancienne fiche reste consultable). */
export async function confirmerPrix(db: PrismaClient, s: Session, devisId: string, prix: Record<string, unknown>, date: Date = new Date()) {
  const c = await contexteConfirmation(db, s, devisId, date)
  if (!c.lignes.length) throw new ErreurMetier('AUCUN_PRIX', 'Aucun prix fournisseur à confirmer sur ce devis')
  const saisis = verifierPrix(c.lignes, prix, true)!
  const { resultat, fiche } = calculerConfirmation(c.devis, c.lignes, saisis, c.seuils, c.fiche)
  await db.$transaction(c.lignes.map((l) => db.demandePrix.update({ where: { id: l.demandeId }, data: { statut: 'CONFIRME', prixConfirmeCents: saisis[l.demandeId], confirmeLe: date } })))
  if (!resultat.revision) return { resultat, devis: await db.devis.findUniqueOrThrow({ where: { id: devisId } }) }

  const d = c.devis
  let ficheId = d.ficheId
  if (c.fiche && fiche) {
    const derniere = await db.fiche.findFirst({ where: { releveId: c.fiche.fiche.releveId }, orderBy: { version: 'desc' } })
    const revision: RevisionDevis = {
      devisId, devisVersion: d.version + 1, precedenteFicheId: d.ficheId, ancienHtCents: d.totalHtCents, ancienTtcCents: d.totalTtcCents,
      ancienStatut: d.statut, ancienEnvoyeLe: d.envoyeLe?.toISOString() ?? null, date: date.toISOString(),
    }
    const nouvelle = await db.fiche.create({ data: {
      releveId: c.fiche.fiche.releveId, version: (derniere?.version ?? 0) + 1, decision: 'VALIDEE', decideLe: date, creeLe: date,
      commentaire: `Révision v${d.version + 1} après confirmation du prix fournisseur`,
      entree: { ...(c.fiche.fiche.entree as object), revision } as object,
      resultat: { ...fiche, sources: [...fiche.sources, `Prix fournisseur confirmé le ${date.toLocaleDateString('fr-FR')}`] } as unknown as object,
    } })
    ficheId = nouvelle.id
  }
  const devis = await db.devis.update({ where: { id: devisId }, data: {
    version: d.version + 1, statut: 'PRET', totalHtCents: resultat.nouveauHtCents, totalTtcCents: resultat.nouveauTtcCents, ficheId,
    envoyeLe: null, prochaineRelance: null, nbRelances: 0, clotureLe: null, motifRefus: null, poseLe: null, pdfPath: null, emailBrouillon: null,
  } })
  return { resultat, devis }
}

export interface EtiquettePrix { texte: string; c: number; ecart: { cents: number; pct: number } | null }

/** `priceTag(d)` : prix attendu, confirmé ou révisé (null si le devis n'a aucune demande de prix). */
export async function etiquettePrix(db: PrismaClient, devis: DevisBase & { version: number }, date: Date): Promise<EtiquettePrix | null> {
  const demandes = await db.demandePrix.findMany({ where: { devisId: devis.id }, orderBy: { demandeLe: 'asc' } })
  if (!demandes.length) return null
  const attente = demandes.filter((d) => d.statut === 'ATTENTE')
  if (attente.length) return { texte: `Prix fournisseur attendu · ${joursEntre(attente[0].demandeLe, date)} j`, c: 0, ecart: null }
  const pct = (cents: number, base: number) => (base ? Math.round((10000 * cents) / base) / 100 : 0)
  const f = await lireFiche(db, devis.ficheId)
  const rev = (f?.fiche.entree as { revision?: RevisionDevis } | null)?.revision
  if (rev) {
    const cents = devis.totalTtcCents - rev.ancienTtcCents
    return { texte: 'Révisé', c: 1, ecart: { cents, pct: pct(cents, rev.ancienTtcCents) } }
  }
  const lignes = await lignesDemandes(db, devis, demandes)
  const prix = Object.fromEntries(demandes.map((d) => [d.id, d.prixConfirmeCents ?? 0]))
  const acomptePct = (await parametresAtelier(db, devis.atelierId)).acomptePct
  if (devis.version > 1) {
    // Devis sans fiche révisé : écart recalculé depuis les prix confirmés (base : total avant révision).
    const { resultat } = calculerConfirmation({ totalHtCents: 0, totalTtcCents: 0 }, lignes, prix, { seuilRevisionPct: 0, seuilRevisionHtCents: 0 }, null)
    return { texte: 'Révisé', c: 1, ecart: { cents: resultat.ecartTtcCents, pct: pct(resultat.ecartTtcCents, devis.totalTtcCents - resultat.ecartTtcCents) } }
  }
  const { resultat } = calculerConfirmation(devis, lignes, prix, { seuilRevisionPct: 100, seuilRevisionHtCents: 0 }, f ? { resultat: f.resultat, acomptePct } : null)
  return { texte: 'Confirmé', c: 2, ecart: { cents: resultat.ecartTtcCents, pct: resultat.ecartPct } }
}

export interface DevisFournisseur {
  devisId: string; contactId: string; client: string; numero: string; ville: string
  lignes: string[]; demandeLe: string; delaiJours: number; attente: boolean; etiquette: EtiquettePrix | null
  /** Demandes encore en attente auprès de ce fournisseur (bouton « Relancer »). */
  demandeIds: string[]
}
export interface SuiviFournisseur { id: string; nom: string; enAttente: number; depuisJours: number; devis: DevisFournisseur[] }

/** `vendors8` : une carte par fournisseur, un bloc par devis (portefeuille filtré par `listerDemandesPrix`). */
export async function suiviPrixFournisseurs(db: PrismaClient, s: Session, date: Date = new Date(), responsable?: string): Promise<SuiviFournisseur[]> {
  const groupes = await listerDemandesPrix(db, s, date)
  const ids = groupes.flatMap((g) => g.demandes.map((d) => d.id))
  const [demandes, fournisseurs] = await Promise.all([
    db.demandePrix.findMany({ where: { id: { in: ids } }, orderBy: { demandeLe: 'asc' } }),
    db.fournisseur.findMany({ where: { atelierId: s.atelierId }, orderBy: { nom: 'asc' } }),
  ])
  const devis = await db.devis.findMany({ where: { id: { in: demandes.map((d) => d.devisId) } } })
  const contacts = await db.contact.findMany({ where: { id: { in: devis.map((d) => d.contactId) } } })
  const gammes = await db.gamme.findMany({ where: { atelierId: s.atelierId, ref: { in: demandes.map((d) => d.gammeRef) } } })
  const etiquettes = new Map<string, EtiquettePrix | null>()
  for (const d of devis) etiquettes.set(d.id, await etiquettePrix(db, d, date))
  const res: SuiviFournisseur[] = []
  for (const f of fournisseurs.filter((x) => x.note !== 'Fabrication interne')) {
    const lot = demandes.filter((d) => d.fournisseurId === f.id)
    const blocs: DevisFournisseur[] = []
    for (const dv of devis) {
      const dd = lot.filter((d) => d.devisId === dv.id)
      const c = contacts.find((x) => x.id === dv.contactId)
      if (!dd.length || !c || (responsable && c.responsableId !== responsable)) continue
      blocs.push({
        devisId: dv.id, contactId: c.id, client: `${c.prenom} ${c.nom}`, numero: dv.numero, ville: c.ville,
        lignes: dd.map((d) => { const g = gammes.find((x) => x.ref === d.gammeRef); return `${g?.famille ?? d.designation} · ${reference(d.gammeRef, g?.largeurStdCm, g?.hauteurStdCm)}` }),
        demandeLe: dd[0].demandeLe.toISOString(), delaiJours: Math.max(...dd.map((d) => d.delaiJours)), attente: dd.some((d) => d.statut === 'ATTENTE'),
        etiquette: etiquettes.get(dv.id) ?? null, demandeIds: dd.filter((d) => d.statut === 'ATTENTE').map((d) => d.id),
      })
    }
    blocs.sort((a, b) => a.demandeLe.localeCompare(b.demandeLe))
    const attente = blocs.filter((b) => b.attente)
    res.push({ id: f.id, nom: f.nom, enAttente: attente.length, depuisJours: attente.length ? Math.max(...attente.map((b) => joursEntre(new Date(b.demandeLe), date))) : 0, devis: blocs })
  }
  return res.sort((a, b) => b.enAttente - a.enAttente || b.devis.length - a.devis.length || a.nom.localeCompare(b.nom))
}

/** `supplier8(i)` : fiche fournisseur (contact, accord-cadre, familles, demandes en attente du portefeuille visible). */
export async function ficheFournisseur(db: PrismaClient, s: Session, id: string, date: Date = new Date()) {
  const f = await db.fournisseur.findFirst({ where: { id, atelierId: s.atelierId } })
  if (!f) throw new ErreurMetier('INTROUVABLE', 'Fournisseur introuvable', 404)
  const interne = f.note === 'Fabrication interne'
  const [gammes, suivi] = await Promise.all([
    db.gamme.findMany({ where: { atelierId: s.atelierId, fournisseurId: id, actif: true }, select: { famille: true } }),
    suiviPrixFournisseurs(db, s, date),
  ])
  const blocs = suivi.find((x) => x.id === id)?.devis ?? []
  return {
    id: f.id, nom: f.nom, email: f.email, interne,
    accord: interne ? 'Fabrication interne' : f.accordActif && (!f.finAccord || f.finAccord >= date) ? 'Actif' : 'À renouveler',
    finAccord: f.finAccord?.toISOString() ?? null, remisePct: f.remisePct,
    delaiJours: blocs.length ? Math.max(...blocs.map((b) => b.delaiJours)) : 3,
    familles: [...new Set(gammes.map((g) => g.famille))].sort(),
    demandes: blocs.filter((b) => b.attente).map((b) => ({ contactId: b.contactId, client: b.client, numero: b.numero, ville: b.ville })),
  }
}
