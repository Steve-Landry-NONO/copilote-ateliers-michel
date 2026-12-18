import type { PrismaClient } from '@/generated/prisma/client'
import { ErreurMetier, responsablesVisibles } from './acces'
import { chargerDevis } from './devis-service'
import { creerContact, type NouveauContact } from './dossiers'
import { parametresAtelier } from './fiche-service'
import type { Session } from './session-jeton'

/** `callForm` : Pas joint (PAS_DE_REPONSE), Joint (JOINT), Rappeler le… (RAPPELER). SIGNE / REFUSE / RELANCE : anciens résultats, conservés. */
export type ResultatAppel = 'SIGNE' | 'REFUSE' | 'RELANCE' | 'PAS_DE_REPONSE' | 'JOINT' | 'RAPPELER'
const RESULTATS: ResultatAppel[] = ['SIGNE', 'REFUSE', 'RELANCE', 'PAS_DE_REPONSE', 'JOINT', 'RAPPELER']

const finJour = (d: Date) => { const f = new Date(d); f.setHours(23, 59, 59, 999); return f }

async function contactsVisibles(db: PrismaClient, s: Session, date: Date) {
  const v = await responsablesVisibles(db, s, date)
  return db.contact.findMany({ where: { atelierId: s.atelierId, ...(v === 'tous' ? {} : { responsableId: { in: v } }) } })
}

export interface Relance {
  devisId: string; numero: string; contactId: string; client: string; telephone: string; responsable: string; responsableId: string
  totalTtcCents: number; echeance: Date; nbRelances: number; envoyeLe: Date | null
  dernierAppel: { date: Date; resultat: string; note: string | null } | null
}

/** Rappels du matin : devis envoyés ou relancés dont l'échéance de relance est atteinte. */
export async function listerRelances(db: PrismaClient, s: Session, aujourdHui: Date = new Date()): Promise<Relance[]> {
  const contacts = await contactsVisibles(db, s, aujourdHui)
  const devis = await db.devis.findMany({
    where: { atelierId: s.atelierId, statut: { in: ['ENVOYE', 'RELANCE'] }, prochaineRelance: { lte: finJour(aujourdHui) }, contactId: { in: contacts.map((c) => c.id) } },
    orderBy: { prochaineRelance: 'asc' },
  })
  const [appels, users] = await Promise.all([
    db.appel.findMany({ where: { devisId: { in: devis.map((d) => d.id) } }, orderBy: { date: 'desc' } }),
    db.utilisateur.findMany({ where: { atelierId: s.atelierId } }),
  ])
  return devis.map((d) => {
    const c = contacts.find((x) => x.id === d.contactId)!
    const a = appels.find((x) => x.devisId === d.id)
    return {
      devisId: d.id, numero: d.numero, contactId: c.id, client: `${c.prenom} ${c.nom}`, telephone: c.telephone,
      responsable: users.find((u) => u.id === c.responsableId)?.prenom ?? c.responsableId, responsableId: c.responsableId,
      totalTtcCents: d.totalTtcCents, echeance: d.prochaineRelance!, nbRelances: d.nbRelances, envoyeLe: d.envoyeLe,
      dernierAppel: a ? { date: a.date, resultat: a.resultat, note: a.note } : null,
    }
  })
}

export async function noterAppel(db: PrismaClient, s: Session, devisId: string, e: { resultat: ResultatAppel; note?: string; rappelLe?: Date }, date: Date = new Date()) {
  if (!RESULTATS.includes(e.resultat)) throw new ErreurMetier('RESULTAT', 'Résultat d’appel inconnu')
  let rappel: Date | null = null
  if (e.resultat === 'RAPPELER') {
    if (!(e.rappelLe instanceof Date) || Number.isNaN(e.rappelLe.getTime())) throw new ErreurMetier('DATE', 'Indiquez la date de rappel')
    const demain = new Date(date); demain.setHours(0, 0, 0, 0); demain.setDate(demain.getDate() + 1)
    rappel = new Date(e.rappelLe); rappel.setHours(9, 0, 0, 0)
    if (rappel < demain) throw new ErreurMetier('DATE', 'La date de rappel doit être au plus tôt demain')
  }
  const { devis } = await chargerDevis(db, s, devisId)
  if (!['ENVOYE', 'RELANCE'].includes(devis.statut)) throw new ErreurMetier('STATUT', `Devis au statut ${devis.statut} : pas de relance possible`)
  const note = typeof e.note === 'string' ? e.note.trim().slice(0, 500) || null : null
  await db.appel.create({ data: { devisId, date, resultat: e.resultat, note, auteurId: s.userId } })
  if (e.resultat === 'SIGNE' || e.resultat === 'REFUSE') {
    return db.devis.update({ where: { id: devisId }, data: { statut: e.resultat, clotureLe: date, prochaineRelance: null } })
  }
  let prochaine = rappel
  if (!prochaine) {
    // Pas joint / Joint : relance suivante selon le calendrier Parametres.relanceJours.
    const params = await parametresAtelier(db, s.atelierId)
    const delai = params.relanceJours[Math.min(devis.nbRelances, params.relanceJours.length - 1)] ?? 3
    prochaine = new Date(date); prochaine.setDate(prochaine.getDate() + delai); prochaine.setHours(9, 0, 0, 0)
  }
  return db.devis.update({ where: { id: devisId }, data: { statut: 'RELANCE', nbRelances: devis.nbRelances + 1, prochaineRelance: prochaine } })
}

export interface EvenementAgenda {
  id: string; debut: Date; type: string; titre: string; contactId: string; client: string; adresse: string
  telephone: string; responsableId: string; releveId: string | null
}

/** Visites et rappels du lundi au samedi de la semaine donnée. */
export async function agendaSemaine(db: PrismaClient, s: Session, lundi: Date): Promise<EvenementAgenda[]> {
  const debut = new Date(lundi); debut.setHours(0, 0, 0, 0)
  const fin = new Date(debut); fin.setDate(fin.getDate() + 6)
  const contacts = await contactsVisibles(db, s, debut)
  const visites = await db.visite.findMany({
    where: { atelierId: s.atelierId, debut: { gte: debut, lt: fin }, contactId: { in: contacts.map((c) => c.id) } }, orderBy: { debut: 'asc' },
  })
  const releves = await db.releve.findMany({ where: { visiteId: { in: visites.map((v) => v.id) } } })
  return visites.map((v) => {
    const c = contacts.find((x) => x.id === v.contactId)!
    return { id: v.id, debut: v.debut, type: v.type, titre: v.titre, contactId: c.id, client: `${c.prenom} ${c.nom}`, adresse: c.adresse,
      telephone: c.telephone, responsableId: c.responsableId, releveId: releves.find((r) => r.visiteId === v.id)?.id ?? null }
  })
}

export async function planifierVisite(db: PrismaClient, s: Session, e: { contactId?: string; nouveauContact?: NouveauContact; debut: Date; type?: 'VISITE' | 'RAPPEL'; objet?: string }) {
  if (!(e.debut instanceof Date) || Number.isNaN(e.debut.getTime())) throw new ErreurMetier('DATE', 'Date de visite invalide')
  let contactId = e.contactId
  if (!contactId && e.nouveauContact) contactId = (await creerContact(db, s, e.nouveauContact)).id
  if (!contactId) throw new ErreurMetier('CONTACT', 'Choisissez un client ou créez-en un')
  const visibles = await contactsVisibles(db, s, e.debut)
  const c = visibles.find((x) => x.id === contactId)
  if (!c) throw new ErreurMetier('INTROUVABLE', 'Dossier introuvable', 404)
  const type = e.type === 'RAPPEL' ? 'RAPPEL' : 'VISITE'
  const objet = typeof e.objet === 'string' && e.objet.trim() ? ` · ${e.objet.trim().slice(0, 80)}` : ''
  return db.visite.create({ data: {
    atelierId: s.atelierId, contactId, debut: e.debut, type,
    titre: type === 'VISITE' ? `Visite chantier — ${c.prenom} ${c.nom}${objet}` : `Rappel · ${c.prenom} ${c.nom}${objet}`,
  } })
}
