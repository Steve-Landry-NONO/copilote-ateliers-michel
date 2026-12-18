import type { PrismaClient } from '@/generated/prisma/client'
import type { Session } from './session-jeton'

export class ErreurMetier extends Error {
  constructor(public code: string, message: string, public statut = 400) { super(message) }
}

/** Remplacements temporaires en cours à une date (un transfert définitif change `responsableId` et n'entre pas ici ; un remplacement arrêté cesse à `interrompuLe`). */
export const filtreRemplacementsActifs = (atelierId: string, date: Date) => ({
  atelierId, definitif: false, debut: { lte: date }, fin: { gte: date }, OR: [{ interrompuLe: null }, { interrompuLe: { gt: date } }],
})

/** Portefeuilles visibles : ADMIN → tous ; commercial → le sien + ceux dont il est remplaçant sur une période active. */
export async function responsablesVisibles(db: PrismaClient, s: Session, date: Date = new Date()): Promise<string[] | 'tous'> {
  if (s.role === 'ADMIN') return 'tous'
  const transferts = await db.transfert.findMany({ where: filtreRemplacementsActifs(s.atelierId, date) })
  const remplace = transferts.filter((t) => t.versUserId === s.userId).map((t) => t.deUserId)
  const absent = transferts.some((t) => t.deUserId === s.userId)
  return absent ? remplace : [s.userId, ...remplace]
}

export async function peutVoirContact(db: PrismaClient, s: Session, contactId: string, date: Date = new Date()): Promise<boolean> {
  const c = await db.contact.findUnique({ where: { id: contactId } })
  if (!c || c.atelierId !== s.atelierId) return false
  const v = await responsablesVisibles(db, s, date)
  return v === 'tous' || v.includes(c.responsableId)
}

export async function exigerContact(db: PrismaClient, s: Session, contactId: string, date?: Date): Promise<void> {
  if (!(await peutVoirContact(db, s, contactId, date))) throw new ErreurMetier('INTROUVABLE', 'Dossier introuvable', 404)
}
