import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import type { PrismaClient } from '@/generated/prisma/client'
import { actionFiche } from '@/lib/fiche-service'
import { marquerEnvoye, preparerEmail } from '@/lib/devis-service'
import type { IaProvider } from '@/lib/ia/provider'
import { preparerBaseTest } from '../helpers/db'
import { releveScenario1 } from '../helpers/scenario'

let db: PrismaClient
const BRUNO = { userId: 'bruno', atelierId: 'atelier-michel', role: 'ADMIN' as const }
const DATE = new Date('2026-12-18T10:00:00')
beforeAll(async () => { db = await preparerBaseTest('envoi') }, 120000)
afterAll(async () => { await db?.$disconnect() })

async function devisValide() {
  const id = await releveScenario1(db)
  await actionFiche(db, BRUNO, id, { action: 'calculer' }, DATE)
  const f = await actionFiche(db, BRUNO, id, { action: 'valider' }, DATE)
  return db.devis.findUniqueOrThrow({ where: { ficheId: f.id } })
}

describe('envoi manuel du devis', () => {
  test('marqué envoyé : relance à J+3', async () => {
    const d = await devisValide()
    const e = await marquerEnvoye(db, BRUNO, d.id, DATE)
    expect(e.statut).toBe('ENVOYE')
    expect(e.prochaineRelance?.toISOString().slice(0, 10)).toBe('2026-12-21')
  })
  test('IA indisponible : brouillon de repli avec le numéro', async () => {
    const d = await devisValide()
    const panne: IaProvider = { nom: 'gemini', genererJson: async () => { throw new Error('quota') } }
    const texte = await preparerEmail(db, BRUNO, d.id, { provider: panne })
    expect(texte).toContain(d.numero)
    expect(texte.length).toBeGreaterThan(80)
  })
  test('IA disponible : texte de l’IA conservé', async () => {
    const d = await devisValide()
    const ia: IaProvider = { nom: 'gemini', genererJson: async () => ({ texte: `Bonjour Test,\nVeuillez trouver le devis ${d.numero}.` }) }
    expect(await preparerEmail(db, BRUNO, d.id, { provider: ia })).toContain('Veuillez trouver')
  })
})
