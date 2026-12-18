/* Contacts V9 : création, modification, « Pas de devis à faire », fiche d'un contact sans devis (visitDialog). */
import type { PrismaClient } from '@/generated/prisma/client'
import { ErreurMetier, exigerContact, responsablesVisibles } from './acces'
import type { Session } from './session-jeton'

export const ORIGINES = ['Site internet', 'Téléphone', 'Recommandation', 'Salon', 'Agence'] as const
export const MESSAGE_CONTACT = 'Vérifiez le nom, l’adresse et le téléphone.'

export interface SaisieContact {
  prenom?: string; nom?: string; telephone?: string; email?: string; adresse?: string; origine?: string
  /** Ignoré pour un commercial (contact créé dans son portefeuille) et à la modification. */
  responsableId?: string
  /** Ancien formulaire : ville saisie à part. Sinon déduite de l'adresse. */
  ville?: string
}

const propre = (x: unknown, max = 200) => (typeof x === 'string' ? x.trim().slice(0, max) : '')

/** Ville déduite de l'adresse : ce qui suit le code postal (« 18 rue Bressigny, 49100 Angers » → « Angers »), sinon le dernier segment après une virgule. */
export function villeDepuisAdresse(adresse: string): string {
  const cp = adresse.match(/\b\d{5}\s+([^,\d][^,]*)$/)
  if (cp) return cp[1].trim().slice(0, 80)
  const morceaux = adresse.split(',').map((m) => m.trim()).filter(Boolean)
  return morceaux.length > 1 ? morceaux[morceaux.length - 1].replace(/^\d{5}\s*/, '').slice(0, 80) : ''
}

/** Contrôles de `saveContact8` : prénom, nom, adresse, téléphone d'au moins 8 chiffres ; e-mail obligatoire. */
function verifier(c: SaisieContact) {
  const data = {
    prenom: propre(c.prenom, 80), nom: propre(c.nom, 80), telephone: propre(c.telephone, 30),
    email: propre(c.email, 120), adresse: propre(c.adresse),
  }
  if (!data.prenom || !data.nom || !data.adresse || data.telephone.replace(/\D/g, '').length < 8) throw new ErreurMetier('CHAMPS', MESSAGE_CONTACT)
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) throw new ErreurMetier('EMAIL', 'Vérifiez l’adresse e-mail.')
  const origine = (ORIGINES as readonly string[]).includes(c.origine ?? '') ? c.origine! : ORIGINES[0]
  const ville = villeDepuisAdresse(data.adresse) || propre(c.ville, 80)
  return { ...data, origine, ville }
}

export async function creerContactV9(db: PrismaClient, s: Session, c: SaisieContact) {
  const data = verifier(c)
  const responsableId = s.role === 'ADMIN' && c.responsableId ? c.responsableId : s.userId
  if (!(await db.utilisateur.findFirst({ where: { id: responsableId, atelierId: s.atelierId } }))) throw new ErreurMetier('RESPONSABLE', 'Responsable inconnu')
  return db.contact.create({ data: { ...data, atelierId: s.atelierId, responsableId } })
}

export async function modifierContactV9(db: PrismaClient, s: Session, id: string, c: SaisieContact, maintenant: Date = new Date()) {
  await exigerContact(db, s, id, maintenant)
  const data = verifier(c)
  return db.contact.update({ where: { id }, data })
}

/** `dismiss7` : « Pas de devis à faire ». */
export async function classerSansSuite(db: PrismaClient, s: Session, id: string, maintenant: Date = new Date()) {
  await exigerContact(db, s, id, maintenant)
  if (await db.devis.count({ where: { contactId: id } })) throw new ErreurMetier('DEVIS', 'Ce contact a déjà un devis.')
  return db.contact.update({ where: { id }, data: { sansSuite: true } })
}

/* ---------- Portefeuille actuel (holder) et remplacement (ownership) ---------- */

function idsDuTransfert(t: { contactIds: string | null }): string[] | null {
  if (!t.contactIds) return null
  try {
    const v = JSON.parse(t.contactIds)
    if (Array.isArray(v)) return v.length ? v.map(String) : null
  } catch { /* liste séparée par des virgules */ }
  const l = t.contactIds.split(',').map((x) => x.trim()).filter(Boolean)
  return l.length ? l : null
}

export interface Remplacement { versUserId: string; fin: Date }

/** Remplacements temporaires en cours, par contact (`moves` non clos, non définitifs, actifs aujourd'hui). */
export async function remplacements(db: PrismaClient, atelierId: string, contacts: { id: string; responsableId: string }[], maintenant: Date) {
  const transferts = await db.transfert.findMany({
    where: { atelierId, definitif: false, interrompuLe: null, debut: { lte: maintenant }, fin: { gte: maintenant } }, orderBy: { creeLe: 'desc' },
  })
  const r = new Map<string, Remplacement>()
  for (const c of contacts) {
    const t = transferts.find((x) => { const ids = idsDuTransfert(x); return x.deUserId === c.responsableId && (!ids || ids.includes(c.id)) })
    if (t) r.set(c.id, { versUserId: t.versUserId, fin: t.fin })
  }
  return r
}

/** Responsable actuel (`holder`) : remplaçant si un remplacement est en cours, sinon le titulaire. */
export function porteur(c: { id: string; responsableId: string }, r: Map<string, Remplacement>) {
  return r.get(c.id)?.versUserId ?? c.responsableId
}

export interface Propriete { titulaire: string; remplacant?: string; retour?: string }

/** Jour local au format AAAA-MM-JJ. */
export const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
/** JJ/MM/AAAA */
export const fr = (d: Date) => iso(d).split('-').reverse().join('/')
/** HH:MM local. */
export const heure = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`

/* ---------- Contacts sans devis (visits) ---------- */

export type PhaseVisite = 0 | 1 | 2
export interface ContactOuvert {
  id: string; nom: string; prenom: string; ville: string; telephone: string; email: string; adresse: string; origine: string
  responsableId: string; porteurId: string
  phase: PhaseVisite
  /** Relevé déjà commencé ou effectué (phase 2). */
  releveId: string | null
  visite: { id: string; date: string; heure: string; famille: string | null; quantite: number | null } | null
}

/** Contacts ouverts (`openLead`) : visibles, sans devis, non classés « Pas de devis à faire ». Phase : 0 à planifier, 1 visite planifiée, 2 relevé effectué. */
export async function contactsOuverts(db: PrismaClient, s: Session, maintenant: Date = new Date(), ids?: string[]): Promise<ContactOuvert[]> {
  const v = await responsablesVisibles(db, s, maintenant)
  return chargerOuverts(db, s.atelierId, v, maintenant, ids)
}

/** Sans contrôle d'accès : réservé aux vérifications internes (ex. conflit d'horaire d'un commercial). */
export async function chargerOuverts(db: PrismaClient, atelierId: string, v: string[] | 'tous', maintenant: Date, ids?: string[]): Promise<ContactOuvert[]> {
  const contacts = await db.contact.findMany({
    where: { atelierId, sansSuite: false, ...(v === 'tous' ? {} : { responsableId: { in: v } }), ...(ids ? { id: { in: ids } } : {}) },
    orderBy: [{ nom: 'asc' }, { prenom: 'asc' }],
  })
  const avecDevis = new Set((await db.devis.findMany({ where: { contactId: { in: contacts.map((c) => c.id) } }, select: { contactId: true } })).map((d) => d.contactId))
  const ouverts = contacts.filter((c) => !avecDevis.has(c.id))
  const cles = ouverts.map((c) => c.id)
  const [visites, releves, r] = await Promise.all([
    db.visite.findMany({ where: { contactId: { in: cles }, type: 'VISITE' }, orderBy: { debut: 'desc' } }),
    db.releve.findMany({ where: { contactId: { in: cles } }, select: { id: true, contactId: true, visiteId: true }, orderBy: { creeLe: 'desc' } }),
    remplacements(db, atelierId, ouverts, maintenant),
  ])
  return ouverts.map((c) => {
    const vi = visites.find((x) => x.contactId === c.id) ?? null
    const rel = releves.filter((x) => x.contactId === c.id)
    const fait = rel.find((x) => vi && x.visiteId === vi.id) ?? rel.find((x) => x.visiteId === null)
    const phase: PhaseVisite = fait ? 2 : vi ? 1 : 0
    return {
      id: c.id, nom: c.nom, prenom: c.prenom, ville: c.ville, telephone: c.telephone, email: c.email, adresse: c.adresse, origine: c.origine,
      responsableId: c.responsableId, porteurId: porteur(c, r), phase, releveId: fait?.id ?? null,
      visite: vi ? { id: vi.id, date: iso(vi.debut), heure: heure(vi.debut), famille: vi.famille, quantite: vi.quantite } : null,
    }
  })
}

/** `actionFor(v)` pour un contact sans devis. */
export function actionContact(c: Pick<ContactOuvert, 'phase' | 'visite'>, maintenant: Date = new Date()): string {
  if (c.phase === 0) return 'Planifier la visite'
  if (c.phase === 2) return 'Préparer le devis'
  const date = c.visite ? c.visite.date.split('-').reverse().join('/') : fr(maintenant)
  return `Faire le relevé · ${date} à ${c.visite?.heure ?? ''}`
}

export interface FicheVisite extends ContactOuvert {
  propriete: Propriete
  action: string
  peutTransferer: boolean
}

/** `visitDialog(j)` : fiche d'un contact sans devis. */
export async function ficheVisite(db: PrismaClient, s: Session, contactId: string, maintenant: Date = new Date()): Promise<FicheVisite> {
  await exigerContact(db, s, contactId, maintenant)
  const [c] = await contactsOuverts(db, s, maintenant, [contactId])
  if (!c) throw new ErreurMetier('INTROUVABLE', 'Ce contact a déjà un devis ou a été classé sans devis.', 404)
  const users = await db.utilisateur.findMany({ where: { atelierId: s.atelierId }, select: { id: true, prenom: true } })
  const nom = (id: string) => users.find((u) => u.id === id)?.prenom ?? id
  const r = await remplacements(db, s.atelierId, [c], maintenant)
  const m = r.get(c.id)
  const propriete: Propriete = m
    ? { titulaire: nom(c.responsableId), remplacant: nom(m.versUserId), retour: fr(new Date(m.fin.getFullYear(), m.fin.getMonth(), m.fin.getDate() + 1)) }
    : { titulaire: nom(c.responsableId) }
  return { ...c, propriete, action: actionContact(c, maintenant), peutTransferer: s.role === 'ADMIN' || c.responsableId === s.userId }
}

/** Données du formulaire contact (`contactForm8`) : adresses visibles pour la liste, responsables (Bruno seulement). */
export async function donneesFormulaireContact(db: PrismaClient, s: Session, maintenant: Date = new Date()) {
  const v = await responsablesVisibles(db, s, maintenant)
  const contacts = await db.contact.findMany({ where: { atelierId: s.atelierId, ...(v === 'tous' ? {} : { responsableId: { in: v } }) }, select: { adresse: true }, orderBy: { adresse: 'asc' } })
  const responsables = s.role === 'ADMIN'
    ? (await db.utilisateur.findMany({ where: { atelierId: s.atelierId }, orderBy: [{ role: 'asc' }, { prenom: 'asc' }], select: { id: true, prenom: true } }))
    : null
  return { adresses: [...new Set(contacts.map((c) => c.adresse).filter(Boolean))], responsables, origines: [...ORIGINES] }
}

/** Contact à modifier (coordonnées actuelles). */
export async function lireContact(db: PrismaClient, s: Session, id: string, maintenant: Date = new Date()) {
  await exigerContact(db, s, id, maintenant)
  const c = await db.contact.findUniqueOrThrow({ where: { id } })
  return { id: c.id, prenom: c.prenom, nom: c.nom, telephone: c.telephone, email: c.email, adresse: c.adresse, origine: c.origine, responsableId: c.responsableId }
}
