import type { PrismaClient } from '@/generated/prisma/client'
import { exigerContact } from './acces'
import type { FicheCalculee } from './calcul/types'
import { fichesArchivees, type RevisionDevis } from './devis-service'
import { formatEuros } from './money'
import { etiquettePrix, joursEntre, lignesDemandes, type EtiquettePrix } from './prix-fournisseurs'
import type { PhotoReleve } from './releve-service'
import type { Session } from './session-jeton'

/** `statuses` / `colors` de la maquette, par statut de devis. */
export const ETATS: Record<string, { texte: string; c: number }> = {
  PRET: { texte: 'En préparation', c: 5 }, ENVOYE: { texte: 'Devis envoyé', c: 1 }, RELANCE: { texte: 'Relancé', c: 1 },
  SIGNE: { texte: 'Signé', c: 2 }, REFUSE: { texte: 'Refusé', c: 3 }, EXPIRE: { texte: 'Expiré', c: 3 },
}
const APPELS: Record<string, string> = {
  PAS_DE_REPONSE: 'Pas joint', JOINT: 'Joint', RAPPELER: 'Rappel programmé', RELANCE: 'À rappeler', SIGNE: 'Signé', REFUSE: 'Refusé',
}

const fr = (d: Date) => d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' })
const hm = (d: Date) => d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
const euros = (c: number) => formatEuros(c).replace(/[\u202f\u00a0]/g, ' ')
const finJour = (d: Date) => { const f = new Date(d); f.setHours(23, 59, 59, 999); return f }
const fichier = (p: PhotoReleve) => `/api/fichiers/${p.chemin.split('/').map(encodeURIComponent).join('/')}`

export interface OuvrageDossier { libelle: string; quantite: number; famille: string; fournisseurId: string | null; fournisseur: string; ref: string; reference: string }

export interface DetailDossier {
  contact: { id: string; nom: string; prenom: string; telephone: string; email: string; adresse: string; ville: string; origine: string }
  /** `ownership(d)` : titulaire, et remplaçant pendant une absence. */
  responsable: { titulaire: string; remplacant: string | null; retourLe: string | null }
  peutTransferer: boolean
  devis: null | {
    id: string; numero: string; version: number; statut: string; htCents: number; ttcCents: number; pdf: boolean
    prochaineRelance: string | null; poseLe: string | null; motifRefus: string | null; echu: boolean; enCours: boolean
  }
  etat: { texte: string; c: number }
  prix: EtiquettePrix | null
  prixEnAttente: boolean
  versions: { libelle: string; url: string }[]
  ouvrages: OuvrageDossier[]
  /** `actionFor(d)` : prochaine action ; `danger` si la relance est échue. */
  action: { texte: string; danger: boolean }
  releve: null | { id: string; statut: string; notes: string; memo: string | null; photos: { nom: string; url: string }[] }
  historique: string[]
}

/** `actionFor(d)` de la maquette, pour un devis. */
export function actionDevis(d: { statut: string; version: number; poseLe: Date | null; prochaineRelance: Date | null }, attente: boolean, date: Date) {
  const enCours = d.statut === 'ENVOYE' || d.statut === 'RELANCE'
  const echu = enCours && !!d.prochaineRelance && d.prochaineRelance <= finJour(date)
  let texte: string
  if (d.poseLe) texte = `Pose le ${fr(d.poseLe)}`
  else if (d.statut === 'PRET' && d.version > 1) texte = `Envoyer la révision v${d.version}`
  else if (attente && d.statut === 'SIGNE') texte = 'Confirmer le prix avant commande'
  else if (enCours) texte = (echu ? 'Appeler aujourd’hui' : d.prochaineRelance ? `Appeler le ${fr(d.prochaineRelance)}` : 'Suivre le client') + (attente ? ' · Relancer le fournisseur' : '')
  else texte = ({ PRET: 'Envoyer le devis', SIGNE: 'Préparer la commande', REFUSE: 'Dossier clôturé', EXPIRE: 'Revoir avec le client' } as Record<string, string>)[d.statut] ?? ''
  return { texte, danger: echu }
}

/** Données du panneau dossier (`detail(j)`), avec contrôle d'accès au portefeuille. */
export async function detailDossier(db: PrismaClient, s: Session, contactId: string, date: Date = new Date()): Promise<DetailDossier> {
  await exigerContact(db, s, contactId, date)
  const c = await db.contact.findUniqueOrThrow({ where: { id: contactId } })
  const [users, transferts, tousDevis, releves, visites] = await Promise.all([
    db.utilisateur.findMany({ where: { atelierId: s.atelierId } }),
    db.transfert.findMany({ where: { atelierId: s.atelierId, deUserId: c.responsableId, debut: { lte: date }, fin: { gte: date }, definitif: false, interrompuLe: null } }),
    db.devis.findMany({ where: { contactId }, orderBy: { creeLe: 'desc' } }),
    db.releve.findMany({ where: { contactId }, orderBy: { creeLe: 'desc' } }),
    db.visite.findMany({ where: { contactId, type: 'VISITE', debut: { gte: new Date(new Date(date).setHours(0, 0, 0, 0)) } }, orderBy: { debut: 'asc' } }),
  ])
  const prenom = (id: string) => users.find((u) => u.id === id)?.prenom ?? id
  const remplacement = transferts.find((t) => !t.contactIds || t.contactIds.includes(contactId))
  const retour = remplacement ? new Date(remplacement.fin.getTime() + 86_400_000) : null

  const devisIds = tousDevis.map((d) => d.id)
  const [appels, demandes, fournisseurs] = await Promise.all([
    db.appel.findMany({ where: { devisId: { in: devisIds } }, orderBy: { date: 'desc' } }),
    db.demandePrix.findMany({ where: { devisId: { in: devisIds } }, orderBy: { demandeLe: 'asc' } }),
    db.fournisseur.findMany({ where: { atelierId: s.atelierId } }),
  ])
  const nomFournisseur = (id: string) => fournisseurs.find((f) => f.id === id)?.nom ?? '—'
  const d = tousDevis[0] ?? null
  const r = releves[0] ?? null
  const attente = !!d && demandes.some((x) => x.devisId === d.id && x.statut === 'ATTENTE')

  // Ouvrages : lignes de la fiche, sinon lignes des demandes de prix, sinon ouvrages du relevé.
  let ouvrages: OuvrageDossier[] = []
  const fiche = d?.ficheId ? await db.fiche.findUnique({ where: { id: d.ficheId } }) : null
  if (fiche) {
    const lignes = (fiche.resultat as unknown as FicheCalculee).lignes
    const gammes = await db.gamme.findMany({ where: { atelierId: s.atelierId, ref: { in: lignes.map((l) => l.gammeRef) } } })
    ouvrages = lignes.map((l) => {
      const g = gammes.find((x) => x.ref === l.gammeRef)
      const ref = `${l.gammeRef}-${Math.round(l.largeurCm * 10)}×${Math.round(l.hauteurCm * 10)}`
      const fournisseur = l.fournisseur || (g ? nomFournisseur(g.fournisseurId) : '—')
      return { libelle: `${l.quantite} × ${g?.famille ?? l.designation}`, quantite: l.quantite, famille: g?.famille ?? l.designation, fournisseurId: g?.fournisseurId ?? null, fournisseur, ref, reference: `${fournisseur} · ${ref}` }
    })
  } else if (d) {
    ouvrages = (await lignesDemandes(db, d, demandes.filter((x) => x.devisId === d.id))).map((l) => ({
      libelle: `${l.quantite} × ${l.famille}`, quantite: l.quantite, famille: l.famille, fournisseurId: l.fournisseurId, fournisseur: l.fournisseur, ref: l.reference, reference: `${l.fournisseur} · ${l.reference}`,
    }))
  } else if (r) {
    const ouv = await db.ouvrage.findMany({ where: { releveId: r.id }, orderBy: { ordre: 'asc' } })
    const gammes = await db.gamme.findMany({ where: { atelierId: s.atelierId, ref: { in: ouv.map((o) => o.gammeRef ?? '') } } })
    ouvrages = ouv.map((o) => {
      const g = gammes.find((x) => x.ref === o.gammeRef)
      const ref = o.gammeRef ? (o.largeurCm && o.hauteurCm ? `${o.gammeRef}-${Math.round(o.largeurCm * 10)}×${Math.round(o.hauteurCm * 10)}` : o.gammeRef) : 'Référence à choisir'
      const fournisseur = g ? nomFournisseur(g.fournisseurId) : '—'
      return { libelle: `${o.quantite ?? 1} × ${g?.famille ?? o.designation}`, quantite: o.quantite ?? 1, famille: g?.famille ?? o.designation, fournisseurId: g?.fournisseurId ?? null, fournisseur, ref, reference: `${fournisseur} · ${ref}` }
    })
  }

  // Versions archivées : fiches précédentes du devis révisé, puis devis plus anciens du même contact.
  const versions: { libelle: string; url: string; quand: number; numero: string }[] = []
  if (d) {
    for (const a of await fichesArchivees(db, d.ficheId)) versions.push({ libelle: `Version ${a.version}`, url: `/api/devis/${d.id}/pdf?fiche=${a.id}`, quand: a.creeLe.getTime(), numero: d.numero })
    for (const o of tousDevis.slice(1)) if (o.ficheId) versions.push({ libelle: `Version ${o.version}`, url: `/api/devis/${o.id}/pdf`, quand: o.creeLe.getTime(), numero: o.numero })
  }
  versions.sort((a, b) => a.quand - b.quand)
  const doublons = new Set(versions.filter((v, i) => versions.findIndex((x) => x.libelle === v.libelle) !== i).map((v) => v.libelle))
  for (const v of versions) if (doublons.has(v.libelle)) v.libelle = `${v.libelle} · ${v.numero}`

  // Historique reconstruit à partir des données (le plus récent d'abord).
  const evts: { quand: Date; texte: string; auteur?: string }[] = [{ quand: c.creeLe, texte: `Contact créé · ${c.origine}` }]
  for (const x of releves) evts.push({ quand: x.creeLe, texte: 'Relevé de chantier', auteur: prenom(x.auteurId) })
  for (const x of tousDevis) {
    evts.push({ quand: x.creeLe, texte: `Devis ${x.numero} préparé` })
    const fx = x.ficheId ? (x.id === d?.id ? fiche : await db.fiche.findUnique({ where: { id: x.ficheId } })) : null
    const chaine = [fx, ...(await Promise.all((await fichesArchivees(db, x.ficheId)).map((a) => db.fiche.findUnique({ where: { id: a.id } }))))]
    let revisee = false
    for (const f of chaine) {
      const rev = (f?.entree as { revision?: RevisionDevis } | null)?.revision
      if (!rev) continue
      revisee = true
      evts.push({ quand: new Date(rev.date), texte: `Nouvelle version v${rev.devisVersion} · version précédente ${euros(rev.ancienTtcCents)} TTC · ${ETATS[rev.ancienStatut]?.texte ?? rev.ancienStatut}` })
      if (rev.ancienEnvoyeLe) evts.push({ quand: new Date(rev.ancienEnvoyeLe), texte: `Devis envoyé · v${rev.devisVersion - 1}` })
    }
    const confirmes = demandes.filter((y) => y.devisId === x.id && y.confirmeLe)
    if (!revisee && x.version > 1 && confirmes.length) {
      evts.push({ quand: confirmes[confirmes.length - 1].confirmeLe!, texte: `Nouvelle version v${x.version} · ${euros(x.totalTtcCents)} TTC à renvoyer` })
    }
    for (const y of demandes.filter((z) => z.devisId === x.id)) {
      evts.push({ quand: y.demandeLe, texte: `Prix demandé · ${nomFournisseur(y.fournisseurId)}` })
      if (y.confirmeLe) evts.push({ quand: y.confirmeLe, texte: `Prix confirmé · ${nomFournisseur(y.fournisseurId)}` })
    }
    if (x.envoyeLe) evts.push({ quand: x.envoyeLe, texte: x.version > 1 ? `Devis envoyé · v${x.version}` : 'Devis envoyé' })
    if (x.clotureLe && ['SIGNE', 'REFUSE', 'EXPIRE'].includes(x.statut)) {
      evts.push({ quand: x.clotureLe, texte: x.statut === 'REFUSE' ? `Refusé · ${x.motifRefus ?? 'motif non renseigné'}` : ETATS[x.statut].texte })
    }
  }
  for (const a of appels) evts.push({ quand: a.date, texte: [APPELS[a.resultat] ?? a.resultat, a.note].filter(Boolean).join(' · '), auteur: prenom(a.auteurId) })
  evts.sort((a, b) => b.quand.getTime() - a.quand.getTime())
  const historique = [
    ...(d?.poseLe ? [`Pose prévue le ${fr(d.poseLe)} à ${hm(d.poseLe)}`] : []),
    ...evts.map((e) => [fr(e.quand), e.auteur, e.texte].filter(Boolean).join(' · ')),
  ]

  let action: { texte: string; danger: boolean }
  if (d) action = actionDevis(d, attente, date)
  else if (r) action = { texte: 'Préparer le devis', danger: false }
  else if (visites[0]) action = { texte: `Faire le relevé · ${fr(visites[0].debut)} à ${hm(visites[0].debut)}`, danger: false }
  else action = { texte: 'Planifier la visite', danger: false }

  let memo: string | null = null
  if (r?.memo) { try { memo = fichier(JSON.parse(r.memo) as PhotoReleve) } catch { memo = null } }

  return {
    contact: { id: c.id, nom: `${c.prenom} ${c.nom}`, prenom: c.prenom, telephone: c.telephone, email: c.email, adresse: c.adresse, ville: c.ville, origine: c.origine },
    responsable: { titulaire: prenom(c.responsableId), remplacant: remplacement ? prenom(remplacement.versUserId) : null, retourLe: retour ? fr(retour) : null },
    peutTransferer: s.role === 'ADMIN' || c.responsableId === s.userId,
    devis: d ? {
      id: d.id, numero: d.numero, version: d.version, statut: d.statut, htCents: d.totalHtCents, ttcCents: d.totalTtcCents, pdf: !!d.ficheId,
      prochaineRelance: d.prochaineRelance?.toISOString() ?? null, poseLe: d.poseLe?.toISOString() ?? null, motifRefus: d.motifRefus,
      echu: action.danger, enCours: d.statut === 'ENVOYE' || d.statut === 'RELANCE',
    } : null,
    etat: d ? ETATS[d.statut] ?? { texte: d.statut, c: 3 } : r ? { texte: 'En préparation', c: 5 } : visites[0] ? { texte: 'RDV planifié', c: 1 } : { texte: 'Nouveau contact', c: 3 },
    prix: d ? await etiquettePrix(db, d, date) : null,
    prixEnAttente: attente,
    versions: versions.map(({ libelle, url }) => ({ libelle, url })),
    ouvrages,
    action,
    releve: r ? {
      id: r.id, statut: r.statut, notes: r.notes, memo,
      photos: ((r.photos ?? []) as unknown as PhotoReleve[]).map((p) => ({ nom: p.nom, url: fichier(p) })),
    } : null,
    historique,
  }
}

export { joursEntre }
