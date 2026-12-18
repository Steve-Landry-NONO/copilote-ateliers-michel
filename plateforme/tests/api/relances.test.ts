import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import type { PrismaClient } from '@/generated/prisma/client'
import { redigerScriptRelance } from '@/lib/ia/assistant'
import type { IaProvider } from '@/lib/ia/provider'
import { agendaSemaine, listerRelances, noterAppel, planifierVisite } from '@/lib/relances'
import { DATE_DEMO, preparerBaseTest } from '../helpers/db'

let db: PrismaClient
const BRUNO = { userId: 'bruno', atelierId: 'atelier-michel', role: 'ADMIN' as const }
const ANAIS = { userId: 'anais', atelierId: 'atelier-michel', role: 'COMMERCIAL' as const }
beforeAll(async () => { db = await preparerBaseTest('relances') }, 120000)
afterAll(async () => { await db?.$disconnect() })
const devisDe = async (nom: string) => {
  const c = await db.contact.findFirstOrThrow({ where: { nom } })
  return db.devis.findFirstOrThrow({ where: { contactId: c.id } })
}

describe('relances', () => {
  test('rappels du matin : 3 dossiers échus, avec dernier appel', async () => {
    const r = await listerRelances(db, BRUNO, DATE_DEMO)
    expect(r.map((x) => x.client).sort()).toEqual(['Claire Martin', 'Marine Dupont', 'Sophie Marchand'])
    expect(r.find((x) => x.client === 'Claire Martin')!.dernierAppel?.resultat).toBe('PAS_DE_REPONSE')
  })
  test('pas de réponse : nbRelances + 1, prochaine relance à J+3', async () => {
    const d = await devisDe('Martin')
    const m = await noterAppel(db, ANAIS, d.id, { resultat: 'PAS_DE_REPONSE' }, DATE_DEMO)
    expect(m.statut).toBe('RELANCE')
    expect(m.nbRelances).toBe(2)
    expect(m.prochaineRelance!.toLocaleDateString('fr-FR')).toBe('20/12/2026')
    expect((await listerRelances(db, BRUNO, DATE_DEMO)).map((x) => x.client)).not.toContain('Claire Martin')
  })
  test('signé : statut final, sort des relances', async () => {
    const d = await devisDe('Marchand')
    const m = await noterAppel(db, BRUNO, d.id, { resultat: 'SIGNE', note: 'OK couleur' }, DATE_DEMO)
    expect(m.statut).toBe('SIGNE')
    expect(m.clotureLe).not.toBeNull()
    expect(m.prochaineRelance).toBeNull()
    expect((await listerRelances(db, BRUNO, DATE_DEMO)).map((x) => x.client)).not.toContain('Sophie Marchand')
  })
  test('hors portefeuille : refusé', async () => {
    const d = await devisDe('Bernard')
    await expect(noterAppel(db, ANAIS, d.id, { resultat: 'REFUSE' }, DATE_DEMO)).rejects.toThrow(/introuvable/i)
  })
  test('résultat inconnu : refusé', async () => {
    const d = await devisDe('Dupont')
    await expect(noterAppel(db, BRUNO, d.id, { resultat: 'PEUT_ETRE' as never }, DATE_DEMO)).rejects.toThrow()
  })
  test('agenda : visites de la semaine et planification', async () => {
    const lundi = new Date('2026-12-14T00:00:00+01:00')
    const avant = await agendaSemaine(db, BRUNO, lundi)
    expect(avant.length).toBe(6)
    const c = await db.contact.findFirstOrThrow({ where: { nom: 'Simon' } })
    await planifierVisite(db, BRUNO, { contactId: c.id, debut: new Date('2026-12-19T10:00:00+01:00') })
    const apres = await agendaSemaine(db, BRUNO, lundi)
    expect(apres.find((v) => v.client === 'Léa Simon')?.titre).toContain('Léa Simon')
    expect((await agendaSemaine(db, ANAIS, lundi)).every((v) => v.responsableId === 'anais')).toBe(true)
  })
  test('script de relance : repli fixe sans IA', async () => {
    const panne: IaProvider = { nom: 'gemini', genererJson: async () => { throw new Error('x') } }
    const t = await redigerScriptRelance({ client: 'Claire Martin', numero: 'DEV-2612-036', totalTtc: '3 460,00 €', nbRelances: 1, joursDepuisEnvoi: 10 }, { provider: panne })
    expect(t).toContain('DEV-2612-036')
  })
})
