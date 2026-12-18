/* Agenda V9 (agenda, monday8, offset8) et planification de visite (planner8, book8, done6). */
import type { PrismaClient } from '@/generated/prisma/client'
import { ErreurMetier, exigerContact, responsablesVisibles } from './acces'
import { chargerOuverts, contactsOuverts, heure, iso, porteur, remplacements } from './contacts'
import { creerReleve } from './releve-service'
import type { Session } from './session-jeton'

const JOUR_MS = 86400000
const NOMS_JOURS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam']
export const MESSAGE_JOUR = 'Choisissez un jour du lundi au samedi et une quantité entière positive.'
export const MESSAGE_CONFLIT = 'Ce commercial a déjà une visite à cette heure.'

/** Lundi (00:00, heure locale) de la semaine de `d`, décalé de `n` semaines (`monday8`). */
export function lundiDe(d: Date, n = 0): Date {
  const l = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  l.setDate(l.getDate() - ((l.getDay() + 6) % 7) + n * 7)
  return l
}

/** `offset8` */
const decaler = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
const jourLocal = (date: string) => { const [a, m, j] = date.split('-').map(Number); return new Date(a, m - 1, j) }

/** Nombre de semaines entre la semaine courante et celle de `date` (AAAA-MM-JJ). */
export function decalageSemaine(date: string, maintenant: Date = new Date()): number {
  return Math.round((lundiDe(jourLocal(date)).getTime() - lundiDe(maintenant).getTime()) / (7 * JOUR_MS))
}

export interface EvenementV9 {
  /** 1 Visite, 2 Pose, 3 Rappel (classes `t1`, `t2`, `t3`). */
  type: 1 | 2 | 3
  label: 'Visite' | 'Pose' | 'Rappel'
  heure: string
  nom: string
  contactId: string
}
export interface JourAgenda { date: string; libelle: string; aujourdHui: boolean; evenements: EvenementV9[] }

/** `agenda()` : semaine du lundi au samedi. Visites planifiées des contacts ouverts, rappels de relance (08:30) et poses. */
export async function agendaV9(db: PrismaClient, s: Session, o: { decalage?: number; responsable?: string }, maintenant: Date = new Date()) {
  const lundi = lundiDe(maintenant, o.decalage ?? 0)
  const fin = decaler(lundi, 6)
  const v = await responsablesVisibles(db, s, maintenant)
  const contacts = await db.contact.findMany({ where: { atelierId: s.atelierId, ...(v === 'tous' ? {} : { responsableId: { in: v } }) } })
  const r = await remplacements(db, s.atelierId, contacts, maintenant)
  const filtre = s.role === 'ADMIN' && o.responsable ? o.responsable : null
  const retenus = contacts.filter((c) => !filtre || porteur(c, r) === filtre)
  const ids = new Set(retenus.map((c) => c.id))
  const nom = (id: string) => { const c = contacts.find((x) => x.id === id)!; return `${c.prenom} ${c.nom}` }

  const evts: (EvenementV9 & { date: string })[] = []
  for (const c of await chargerOuverts(db, s.atelierId, v, maintenant)) {
    if (ids.has(c.id) && c.phase === 1 && c.visite) evts.push({ date: c.visite.date, heure: c.visite.heure, type: 1, label: 'Visite', nom: `${c.prenom} ${c.nom}`, contactId: c.id })
  }
  const devis = await db.devis.findMany({
    where: { atelierId: s.atelierId, contactId: { in: [...ids] }, OR: [
      { statut: { in: ['ENVOYE', 'RELANCE'] }, prochaineRelance: { gte: lundi, lt: fin } },
      { poseLe: { gte: lundi, lt: fin } },
    ] },
  })
  for (const d of devis) {
    if (['ENVOYE', 'RELANCE'].includes(d.statut) && d.prochaineRelance && d.prochaineRelance >= lundi && d.prochaineRelance < fin) {
      evts.push({ date: iso(d.prochaineRelance), heure: '08:30', type: 3, label: 'Rappel', nom: nom(d.contactId), contactId: d.contactId })
    }
    if (d.poseLe && d.poseLe >= lundi && d.poseLe < fin) evts.push({ date: iso(d.poseLe), heure: heure(d.poseLe), type: 2, label: 'Pose', nom: nom(d.contactId), contactId: d.contactId })
  }

  const aujourdHui = iso(maintenant)
  const jours: JourAgenda[] = NOMS_JOURS.map((n, i) => {
    const date = iso(decaler(lundi, i))
    return {
      date, libelle: `${n} ${date.slice(8, 10)}/${date.slice(5, 7)}`, aujourdHui: date === aujourdHui,
      evenements: evts.filter((e) => e.date === date).sort((a, b) => a.heure.localeCompare(b.heure)).map((e) => ({ type: e.type, label: e.label, heure: e.heure, nom: e.nom, contactId: e.contactId })),
    }
  })
  return { lundi: iso(lundi), samedi: iso(decaler(lundi, 5)), jours, total: jours.reduce((n, j) => n + j.evenements.length, 0) }
}

const ORDRE_FAMILLES = ['Fenêtre PVC', 'Baie aluminium', 'Porte-fenêtre PVC', 'Volet roulant']

/** Familles distinctes du catalogue actif (`families`). */
export async function familles(db: PrismaClient, atelierId: string): Promise<string[]> {
  const g = await db.gamme.findMany({ where: { atelierId, actif: true }, select: { famille: true }, distinct: ['famille'] })
  const rang = (f: string) => { const i = ORDRE_FAMILLES.indexOf(f); return i < 0 ? ORDRE_FAMILLES.length : i }
  return g.map((x) => x.famille).sort((a, b) => rang(a) - rang(b) || a.localeCompare(b, 'fr'))
}

/** Données de `planner8` : contacts ouverts, familles, date minimale. */
export async function donneesPlanification(db: PrismaClient, s: Session, maintenant: Date = new Date()) {
  const [contacts, f] = await Promise.all([contactsOuverts(db, s, maintenant), familles(db, s.atelierId)])
  return { contacts, familles: f, aujourdHui: iso(maintenant), lundi: iso(lundiDe(maintenant)) }
}

export interface SaisieVisite { contactId?: string; date?: string; heure?: string; famille?: string; quantite?: number }

/** `book8` : enregistre le rendez-vous (met à jour la visite planifiée du contact ou en crée une). */
export async function planifierVisiteV9(db: PrismaClient, s: Session, e: SaisieVisite, maintenant: Date = new Date()) {
  const contactId = typeof e.contactId === 'string' ? e.contactId : ''
  if (!contactId) throw new ErreurMetier('CONTACT', 'Choisissez un contact.')
  await exigerContact(db, s, contactId, maintenant)
  const date = typeof e.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(e.date) ? e.date : ''
  const h = typeof e.heure === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(e.heure) ? e.heure : ''
  if (!date || !h || Number.isNaN(jourLocal(date).getTime())) throw new ErreurMetier('DATE', 'Indiquez la date et l’heure du rendez-vous.')
  const q = Number(e.quantite)
  if (jourLocal(date).getDay() === 0 || !Number.isInteger(q) || q < 1 || q > 999) throw new ErreurMetier('JOUR_QUANTITE', MESSAGE_JOUR)
  if (date < iso(maintenant)) throw new ErreurMetier('DATE', 'Choisissez une date à partir d’aujourd’hui.')
  const fams = await familles(db, s.atelierId)
  if (!e.famille || !fams.includes(e.famille)) throw new ErreurMetier('OUVRAGE', 'Choisissez un ouvrage du catalogue.')

  const tous = await chargerOuverts(db, s.atelierId, 'tous', maintenant)
  const c = tous.find((x) => x.id === contactId)
  if (!c) throw new ErreurMetier('CLOS', 'Ce contact a déjà un devis ou a été classé sans devis.')
  if (tous.some((o) => o.id !== c.id && o.phase === 1 && o.porteurId === c.porteurId && o.visite?.date === date && o.visite.heure === h)) {
    throw new ErreurMetier('CONFLIT', MESSAGE_CONFLIT)
  }
  const [a, m, j] = date.split('-').map(Number)
  const [hh, mm] = h.split(':').map(Number)
  const data = { debut: new Date(a, m - 1, j, hh, mm), famille: e.famille, quantite: q, titre: `Visite chantier — ${c.prenom} ${c.nom} · ${q} × ${e.famille}` }
  const visite = c.phase === 1 && c.visite
    ? await db.visite.update({ where: { id: c.visite.id }, data })
    : await db.visite.create({ data: { ...data, atelierId: s.atelierId, contactId, type: 'VISITE' } })
  return { visiteId: visite.id, date, decalage: decalageSemaine(date, maintenant) }
}

/** `done6` : « Relevé effectué » : crée le relevé depuis la visite planifiée, sans l'ouvrir. */
export async function releveEffectue(db: PrismaClient, s: Session, contactId: string, maintenant: Date = new Date()): Promise<string> {
  await exigerContact(db, s, contactId, maintenant)
  const [c] = await contactsOuverts(db, s, maintenant, [contactId])
  if (!c || c.phase !== 1 || !c.visite) throw new ErreurMetier('VISITE', 'Aucune visite planifiée pour ce contact.')
  return creerReleve(db, s, { visiteId: c.visite.id })
}
