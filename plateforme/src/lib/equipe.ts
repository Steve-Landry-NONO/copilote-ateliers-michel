import type { PrismaClient, Transfert } from '@/generated/prisma/client'
import { ErreurMetier, filtreRemplacementsActifs, responsablesVisibles } from './acces'
import type { Role, Session } from './session-jeton'

const JOUR = 86_400_000
const jourLocal = (iso: string | undefined, fin: boolean) => {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null
  return new Date(`${iso}T${fin ? '23:59:59.999' : '00:00:00'}`)
}
const debutJour = (d: Date) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x }
/** Date locale au format AAAA-MM-JJ. */
export const isoLocal = (d: Date) => d.toLocaleDateString('sv-SE')
const FIN_DES_TEMPS = new Date('9999-12-31T23:59:59')

const MSG_DATES = 'Vérifiez les dates du remplacement.'
const MSG_DELEGUE = 'Un contact est déjà délégué sur cette période.'

/** Un remplacement temporaire couvre-t-il une partie de [de, a] ? Arrêté, il cesse à `interrompuLe` (exclu). */
function chevauche(t: Transfert, de: Date, a: Date): boolean {
  if (t.definitif || t.debut > a) return false
  if (t.interrompuLe) return t.interrompuLe > de && t.interrompuLe > t.debut && t.fin >= de
  return t.fin >= de
}

/** Utilisateurs de l'atelier dans l'ordre de la maquette : commerciaux par prénom, puis l'administrateur. */
async function equipe(db: PrismaClient, atelierId: string) {
  const us = await db.utilisateur.findMany({ where: { atelierId } })
  return us.sort((a, b) => Number(a.role === 'ADMIN') - Number(b.role === 'ADMIN') || a.prenom.localeCompare(b.prenom, 'fr'))
}

export interface EntreeTransfert { deUserId?: string; versUserId?: string; debut?: string; fin?: string; definitif?: boolean; contactIds?: string[] }

/**
 * `scheduleMove` de la maquette.
 * - Remplacement temporaire : porte sur tout le portefeuille du titulaire (le contrôle d'accès fonctionne par portefeuille) ;
 *   pendant la période, le remplaçant le voit et le titulaire ne le voit plus.
 * - Transfert définitif : les contacts cochés (et leurs devis) changent de responsable, immédiatement et sans retour.
 * Droits : l'administrateur pour tous, un commercial pour lui-même.
 */
export async function creerTransfert(db: PrismaClient, s: Session, e: EntreeTransfert, date: Date = new Date()) {
  if (!e.deUserId || !e.versUserId) throw new ErreurMetier('TRANSFERT_INCOMPLET', 'Titulaire et destinataire requis')
  if (s.role !== 'ADMIN' && s.userId !== e.deUserId) throw new ErreurMetier('INTERDIT', 'Vous ne pouvez transférer que vos propres contacts', 403)
  if (e.deUserId === e.versUserId) throw new ErreurMetier('TRANSFERT_INVALIDE', 'Choisissez une autre personne')
  const n = await db.utilisateur.count({ where: { atelierId: s.atelierId, id: { in: [e.deUserId, e.versUserId] } } })
  if (n !== 2) throw new ErreurMetier('UTILISATEUR_INCONNU', 'Utilisateur inconnu')

  const portefeuille = await db.contact.findMany({ where: { atelierId: s.atelierId, responsableId: e.deUserId }, select: { id: true } })
  const remplacements = await db.transfert.findMany({ where: { atelierId: s.atelierId, deUserId: e.deUserId, definitif: false } })
  const base = { atelierId: s.atelierId, deUserId: e.deUserId, versUserId: e.versUserId, parUserId: s.userId }

  if (e.definitif) {
    const ids = Array.isArray(e.contactIds) ? [...new Set(e.contactIds)] : []
    if (!ids.length) throw new ErreurMetier('AUCUN_CONTACT', 'Sélectionnez au moins un contact.')
    const siens = new Set(portefeuille.map((c) => c.id))
    if (ids.some((id) => !siens.has(id))) throw new ErreurMetier('CONTACT_INCONNU', 'Ce contact n’appartient pas au titulaire.')
    if (remplacements.some((t) => chevauche(t, date, FIN_DES_TEMPS))) throw new ErreurMetier('DEJA_DELEGUE', MSG_DELEGUE)
    const [t] = await db.$transaction([
      db.transfert.create({ data: { ...base, debut: date, fin: date, definitif: true, contactIds: JSON.stringify(ids) } }),
      db.contact.updateMany({ where: { id: { in: ids } }, data: { responsableId: e.versUserId } }),
      db.devis.updateMany({ where: { atelierId: s.atelierId, contactId: { in: ids } }, data: { responsableId: e.versUserId } }),
    ])
    return t
  }

  const debut = jourLocal(e.debut, false)
  const fin = jourLocal(e.fin, true)
  if (!debut || !fin || debut < debutJour(date) || fin < debut) throw new ErreurMetier('DATES_INVALIDES', MSG_DATES)
  if (remplacements.some((t) => chevauche(t, debut, fin))) throw new ErreurMetier('DEJA_DELEGUE', MSG_DELEGUE)
  return db.transfert.create({ data: { ...base, debut, fin, definitif: false, contactIds: JSON.stringify(portefeuille.map((c) => c.id)) } })
}

/** `stopMove` : met fin au remplacement maintenant, sans effacer l'historique. Réservé à l'administrateur ou au titulaire. */
export async function interrompreTransfert(db: PrismaClient, s: Session, id: string, date: Date = new Date()) {
  const t = await db.transfert.findFirst({ where: { id, atelierId: s.atelierId } })
  if (!t) throw new ErreurMetier('INTROUVABLE', 'Remplacement introuvable', 404)
  if (s.role !== 'ADMIN' && s.userId !== t.deUserId) throw new ErreurMetier('INTERDIT', 'Seul le titulaire ou l’administrateur peut arrêter ce remplacement', 403)
  if (t.definitif) throw new ErreurMetier('TRANSFERT_DEFINITIF', 'Un transfert définitif ne s’arrête pas')
  if (t.interrompuLe) throw new ErreurMetier('DEJA_ARRETE', 'Ce remplacement est déjà arrêté')
  if (t.fin < date) throw new ErreurMetier('DEJA_TERMINE', 'Ce remplacement est déjà terminé')
  return db.transfert.update({ where: { id }, data: { interrompuLe: date, interrompuPar: s.userId } })
}

export type EtatTransfert = 'Prévu' | 'En cours' | 'Terminé' | 'Interrompu' | 'Définitif'
export interface TransfertAffiche {
  id: string; de: { id: string; prenom: string }; vers: { id: string; prenom: string }; etat: EtatTransfert; definitif: boolean
  debut: Date; fin: Date; creeLe: Date; par: string; interrompuLe: Date | null; interrompuPar: string | null
  nbContacts: number; contacts: string[]; peutArreter: boolean
}

/** Historique des transferts : tous pour l'administrateur, ceux où l'on est titulaire ou remplaçant pour un commercial. */
export async function listerTransferts(db: PrismaClient, s: Session, date: Date = new Date()): Promise<TransfertAffiche[]> {
  const admin = s.role === 'ADMIN'
  const [transferts, users, visibles] = await Promise.all([
    db.transfert.findMany({
      where: { atelierId: s.atelierId, ...(admin ? {} : { OR: [{ deUserId: s.userId }, { versUserId: s.userId }] }) },
      orderBy: [{ creeLe: 'desc' }, { id: 'desc' }],
    }),
    db.utilisateur.findMany({ where: { atelierId: s.atelierId } }),
    responsablesVisibles(db, s, date),
  ])
  const ids = transferts.flatMap((t) => (t.contactIds ? (JSON.parse(t.contactIds) as string[]) : []))
  const contacts = await db.contact.findMany({ where: { id: { in: ids } } })
  const voit = (resp: string) => visibles === 'tous' || resp === s.userId || visibles.includes(resp)
  const prenom = (id: string | null) => users.find((u) => u.id === id)?.prenom ?? '—'
  return transferts.map((t) => {
    const cles = t.contactIds ? (JSON.parse(t.contactIds) as string[]) : []
    const etat: EtatTransfert = t.interrompuLe ? 'Interrompu' : t.definitif ? 'Définitif' : t.debut > date ? 'Prévu' : t.fin < date ? 'Terminé' : 'En cours'
    return {
      id: t.id, de: { id: t.deUserId, prenom: prenom(t.deUserId) }, vers: { id: t.versUserId, prenom: prenom(t.versUserId) }, etat, definitif: t.definitif,
      debut: t.debut, fin: t.fin, creeLe: t.creeLe, par: prenom(t.parUserId), interrompuLe: t.interrompuLe,
      interrompuPar: t.interrompuPar ? prenom(t.interrompuPar) : null, nbContacts: cles.length,
      contacts: contacts.filter((c) => cles.includes(c.id) && voit(c.responsableId)).map((c) => `${c.prenom} ${c.nom}`),
      peutArreter: !t.definitif && !t.interrompuLe && date <= t.fin && (admin || s.userId === t.deUserId),
    }
  })
}

export interface PersonneEquipe {
  id: string; prenom: string; role: string; admin: boolean
  contactsActifs: number; devis: number; rendezVous: number
  /** Portefeuilles visibles à la date : « tous » pour l'administrateur, sinon les prénoms des titulaires. */
  voit: 'tous' | string[]
}

/** Cartes par personne de `account` : à une date donnée (date de démonstration), qui détient quoi et qui voit quoi. */
export async function resumeEquipe(db: PrismaClient, s: Session, date: Date = new Date()): Promise<PersonneEquipe[]> {
  const users = await equipe(db, s.atelierId)
  const ordonnes = [...users.filter((u) => u.role === 'ADMIN'), ...users.filter((u) => u.role !== 'ADMIN')]
  const cibles = s.role === 'ADMIN' ? ordonnes : ordonnes.filter((u) => u.id === s.userId)
  const [actifs, contacts, devis, visites] = await Promise.all([
    db.transfert.findMany({ where: filtreRemplacementsActifs(s.atelierId, date) }),
    db.contact.findMany({ where: { atelierId: s.atelierId }, select: { id: true, responsableId: true, sansSuite: true } }),
    db.devis.findMany({ where: { atelierId: s.atelierId }, select: { responsableId: true } }),
    db.visite.findMany({ where: { atelierId: s.atelierId, debut: { gte: debutJour(date) } }, select: { contactId: true } }),
  ])
  const remplacant = new Map(actifs.map((t) => [t.deUserId, t.versUserId]))
  const detenteur = (resp: string) => remplacant.get(resp) ?? resp
  const respContact = new Map(contacts.map((c) => [c.id, c.responsableId]))
  return Promise.all(cibles.map(async (u) => {
    const v = await responsablesVisibles(db, { userId: u.id, atelierId: s.atelierId, role: u.role as Role }, date)
    return {
      id: u.id, prenom: u.prenom, role: u.description.split(' · ')[0], admin: u.role === 'ADMIN',
      contactsActifs: contacts.filter((c) => !c.sansSuite && detenteur(c.responsableId) === u.id).length,
      devis: devis.filter((d) => detenteur(d.responsableId) === u.id).length,
      rendezVous: visites.filter((x) => respContact.has(x.contactId) && detenteur(respContact.get(x.contactId)!) === u.id).length,
      voit: v === 'tous' ? 'tous' : users.filter((x) => v.includes(x.id)).sort((a, b) => Number(b.id === u.id) - Number(a.id === u.id)).map((x) => x.prenom),
    }
  }))
}

export interface PreparationTransfert {
  titulaire: { id: string; prenom: string }
  candidats: { id: string; prenom: string }[]
  contacts: { id: string; nom: string; delegue: boolean }[]
  selection: string[]
  aujourdHui: string
  finParDefaut: string
}

/** Données de la fenêtre « Transférer des contacts » (`transfer(src, key)`), depuis un titulaire ou un contact. */
export async function preparerTransfert(db: PrismaClient, s: Session, e: { titulaireId?: string; contactId?: string }, date: Date = new Date()): Promise<PreparationTransfert> {
  let titulaireId = e.titulaireId ?? s.userId
  const selection: string[] = []
  if (e.contactId) {
    const c = await db.contact.findFirst({ where: { id: e.contactId, atelierId: s.atelierId } })
    if (!c) throw new ErreurMetier('INTROUVABLE', 'Contact introuvable', 404)
    titulaireId = c.responsableId
    selection.push(c.id)
  }
  if (s.role !== 'ADMIN' && titulaireId !== s.userId) throw new ErreurMetier('INTERDIT', 'Vous ne pouvez transférer que vos propres contacts', 403)
  const users = await equipe(db, s.atelierId)
  const titulaire = users.find((u) => u.id === titulaireId)
  if (!titulaire) throw new ErreurMetier('UTILISATEUR_INCONNU', 'Utilisateur inconnu', 404)
  const [contacts, remplacements] = await Promise.all([
    db.contact.findMany({ where: { atelierId: s.atelierId, responsableId: titulaireId }, orderBy: [{ prenom: 'asc' }, { nom: 'asc' }] }),
    db.transfert.findMany({ where: { atelierId: s.atelierId, deUserId: titulaireId, definitif: false } }),
  ])
  const delegue = remplacements.some((t) => chevauche(t, date, FIN_DES_TEMPS))
  return {
    titulaire: { id: titulaire.id, prenom: titulaire.prenom },
    candidats: users.filter((u) => u.id !== titulaireId).map((u) => ({ id: u.id, prenom: u.prenom })),
    contacts: contacts.map((c) => ({ id: c.id, nom: `${c.prenom} ${c.nom}`, delegue })),
    selection, aujourdHui: isoLocal(date), finParDefaut: isoLocal(new Date(date.getTime() + 7 * JOUR)),
  }
}

export interface Statistiques {
  periodeJours: number; devisEnvoyes: number; signes: number; refus: number; transformationPct: number
  signeHtCents: number; enAttenteHtCents: number; montantMoyenHtCents: number; delaiSignatureJours: number | null
  creationMoyenneHeures: number | null
  parcours: { relevesAvecDevis: number; envoyes: number; relances: number; signesApresRelance: number }
  /** Devis envoyés sur la période précédente de même durée, et écart. */
  envoyesPeriodePrecedente: number; evolutionEnvois: number
  /** Moyenne HT des devis envoyés (« Montant moyen HT » de la maquette). */
  montantMoyenEnvoyeHtCents: number | null
  /** Du début du relevé à la validation de la fiche, en minutes (null si aucune fiche validée sur la période). */
  creationMoyenneMinutes: number | null
  motifsRefus: string[]; expires: number
  fournisseur: {
    envoisIndicatifs: number; reponseMoyenneJours: number | null; versionsReviseesPct: number | null
    montantAbsorbeHtCents: number; produitsPreferesPct: number | null
  }
}

const moyenne = (xs: number[], pas = 10) => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * pas) / pas : null)

/**
 * Indicateurs de `analytics`, limités aux portefeuilles visibles.
 * Cohorte : devis dont la date de référence (envoi, sinon création) tombe dans les `periodeJours` derniers jours.
 */
export async function statistiques(db: PrismaClient, s: Session, periodeJours: 7 | 30 | 90, aujourdHui: Date = new Date(), responsableId?: string): Promise<Statistiques> {
  const visibles = await responsablesVisibles(db, s, aujourdHui)
  let filtre: string[] | undefined = visibles === 'tous' ? undefined : visibles
  if (responsableId) filtre = filtre ? filtre.filter((id) => id === responsableId) : [responsableId]
  const depuis = new Date(aujourdHui.getTime() - periodeJours * JOUR)
  const avant = new Date(depuis.getTime() - periodeJours * JOUR)
  const tous = await db.devis.findMany({ where: {
    atelierId: s.atelierId, ...(filtre ? { responsableId: { in: filtre } } : {}),
    OR: [{ envoyeLe: { gte: avant, lte: aujourdHui } }, { envoyeLe: null, creeLe: { gte: depuis, lte: aujourdHui } }],
  } })
  const reference = (d: (typeof tous)[number]) => d.envoyeLe ?? d.creeLe
  const cohorte = tous.filter((d) => reference(d) >= depuis)
  const devis = cohorte.filter((d) => d.envoyeLe)
  const signes = devis.filter((d) => d.statut === 'SIGNE')
  const signeHtCents = signes.reduce((t, d) => t + d.totalHtCents, 0)
  const delais = signes.filter((d) => d.clotureLe && d.envoyeLe).map((d) => (d.clotureLe!.getTime() - d.envoyeLe!.getTime()) / JOUR)
  const precedents = tous.filter((d) => d.envoyeLe && d.envoyeLe < depuis).length

  // Temps de création : du relevé à la fiche validée.
  const fiches = await db.fiche.findMany({ where: { id: { in: cohorte.map((d) => d.ficheId).filter((x): x is string => !!x) } } })
  const releves = await db.releve.findMany({ where: { id: { in: fiches.map((f) => f.releveId) } } })
  const debutReleve = new Map(releves.map((r) => [r.id, r.creeLe.getTime()]))
  const durees = fiches.filter((f) => f.decideLe && debutReleve.has(f.releveId)).map((f) => f.decideLe!.getTime() - debutReleve.get(f.releveId)!).filter((ms) => ms >= 0)

  // Suivi fournisseur.
  const demandes = await db.demandePrix.findMany({ where: { atelierId: s.atelierId, devisId: { in: cohorte.map((d) => d.id) } } })
  const confirmees = demandes.filter((d) => d.statut === 'CONFIRME' && d.confirmeLe)
  const indicatifs = devis.filter((d) => demandes.some((x) => x.devisId === d.id && (x.statut === 'ATTENTE' || (x.confirmeLe && d.envoyeLe! < x.confirmeLe)))).length
  const devisConfirmes = cohorte.filter((d) => confirmees.some((x) => x.devisId === d.id))
  const lignesParFiche = new Map(fiches.map((f) => [f.id, ((f.resultat as { lignes?: { gammeRef: string; totalHtCents: number }[] } | null)?.lignes ?? [])]))
  let absorbe = 0
  for (const x of confirmees) {
    const d = cohorte.find((c) => c.id === x.devisId)
    if (!d || d.version > 1 || !d.ficheId || x.prixConfirmeCents === null) continue
    const ligne = lignesParFiche.get(d.ficheId)?.find((l) => l.gammeRef === x.gammeRef)
    if (ligne) absorbe += Math.max(0, x.prixConfirmeCents - ligne.totalHtCents)
  }
  const lignes = [...lignesParFiche.values()].flat()
  const [gammes, prefs] = await Promise.all([
    db.gamme.findMany({ where: { atelierId: s.atelierId, ref: { in: lignes.map((l) => l.gammeRef) } }, select: { ref: true, famille: true, fournisseurId: true } }),
    db.preferenceFournisseur.findMany({ where: { atelierId: s.atelierId, rang: 1 } }),
  ])
  const premier = new Map(prefs.map((p) => [p.famille, p.fournisseurId]))
  const preferes = lignes.filter((l) => { const g = gammes.find((x) => x.ref === l.gammeRef); return g && premier.get(g.famille) === g.fournisseurId }).length

  return {
    periodeJours, devisEnvoyes: devis.length, signes: signes.length, refus: devis.filter((d) => d.statut === 'REFUSE').length,
    transformationPct: devis.length ? Math.round((signes.length / devis.length) * 100) : 0,
    signeHtCents, enAttenteHtCents: devis.filter((d) => d.statut === 'ENVOYE' || d.statut === 'RELANCE').reduce((t, d) => t + d.totalHtCents, 0),
    montantMoyenHtCents: signes.length ? Math.round(signeHtCents / signes.length) : 0,
    delaiSignatureJours: moyenne(delais), creationMoyenneHeures: moyenne(durees.map((ms) => ms / 3_600_000)),
    parcours: {
      relevesAvecDevis: cohorte.length, envoyes: devis.length,
      relances: devis.filter((d) => d.nbRelances > 0 || d.statut === 'RELANCE').length,
      signesApresRelance: signes.filter((d) => d.nbRelances > 0).length,
    },
    envoyesPeriodePrecedente: precedents, evolutionEnvois: devis.length - precedents,
    montantMoyenEnvoyeHtCents: devis.length ? Math.round(devis.reduce((t, d) => t + d.totalHtCents, 0) / devis.length) : null,
    creationMoyenneMinutes: moyenne(durees.map((ms) => ms / 60_000), 1),
    motifsRefus: cohorte.map((d) => d.motifRefus).filter((m): m is string => !!m),
    expires: cohorte.filter((d) => d.statut === 'EXPIRE').length,
    fournisseur: {
      envoisIndicatifs: indicatifs,
      reponseMoyenneJours: moyenne(confirmees.map((x) => (x.confirmeLe!.getTime() - x.demandeLe.getTime()) / JOUR)),
      versionsReviseesPct: devisConfirmes.length ? Math.round((100 * devisConfirmes.filter((d) => d.version > 1).length) / devisConfirmes.length) : null,
      montantAbsorbeHtCents: absorbe, produitsPreferesPct: lignes.length ? Math.round((100 * preferes) / lignes.length) : null,
    },
  }
}
