import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import type { PrismaClient } from '@/generated/prisma/client'
import { ErreurMetier, peutVoirContact } from '@/lib/acces'
import { lireReleve } from '@/lib/releve-service'
import { creerTransfert, interrompreTransfert, statistiques } from '@/lib/equipe'
import { DATE_DEMO, preparerBaseTest } from './helpers/db'

let db: PrismaClient
const BRUNO = { userId: 'bruno', atelierId: 'atelier-michel', role: 'ADMIN' as const }
const ANAIS = { userId: 'anais', atelierId: 'atelier-michel', role: 'COMMERCIAL' as const }
const NICOLAS = { userId: 'nicolas', atelierId: 'atelier-michel', role: 'COMMERCIAL' as const }
const le = (j: string) => new Date(`2026-12-${j}T12:00:00`)
let bernard: string
beforeAll(async () => {
  db = await preparerBaseTest('acces')
  bernard = (await db.contact.findFirstOrThrow({ where: { nom: 'Bernard' } })).id
}, 120000)
afterAll(async () => { await db?.$disconnect() })

describe('règles d’accès', () => {
  test('Anaïs ne voit pas un client de Nicolas', async () => {
    expect(await peutVoirContact(db, ANAIS, bernard, DATE_DEMO)).toBe(false)
  })
  test('relevé de Nicolas lu par Anaïs : 404', async () => {
    const r = await db.releve.findFirstOrThrow({ where: { auteurId: 'nicolas', contactId: { not: '' } } })
    const err = await lireReleve(db, ANAIS, r.id).catch((e) => e)
    expect(err).toBeInstanceOf(ErreurMetier)
    expect(err.statut).toBe(404)
  })
  test('relevé sans client : visible de son auteur seulement', async () => {
    const r = await db.releve.create({ data: { atelierId: 'atelier-michel', contactId: '', auteurId: 'nicolas', statut: 'BROUILLON', contexte: {}, photos: [] } })
    expect((await lireReleve(db, NICOLAS, r.id)).releve.id).toBe(r.id)
    expect((await lireReleve(db, ANAIS, r.id).catch((e) => e)).statut).toBe(404)
  })
  test('transfert Nicolas → Anaïs du 17 au 20/12', async () => {
    await creerTransfert(db, BRUNO, { deUserId: 'nicolas', versUserId: 'anais', debut: '2026-12-17', fin: '2026-12-20' }, DATE_DEMO)
    expect(await peutVoirContact(db, ANAIS, bernard, le('18'))).toBe(true)
    expect(await peutVoirContact(db, ANAIS, bernard, le('20'))).toBe(true)
    expect(await peutVoirContact(db, ANAIS, bernard, le('21'))).toBe(false)
    expect(await peutVoirContact(db, NICOLAS, bernard, le('18'))).toBe(false)
    expect(await peutVoirContact(db, NICOLAS, bernard, le('21'))).toBe(true)
    expect(await peutVoirContact(db, BRUNO, bernard, le('18'))).toBe(true)
  })
  test('transfert : un commercial ne transfère que ses propres contacts', async () => {
    const err = await creerTransfert(db, ANAIS, { deUserId: 'nicolas', versUserId: 'anais', debut: '2026-12-22', fin: '2026-12-23' }, DATE_DEMO).catch((e) => e)
    expect(err.statut).toBe(403)
    await expect(creerTransfert(db, ANAIS, { deUserId: 'anais', versUserId: 'nicolas', debut: '2026-12-22', fin: '2026-12-23' }, DATE_DEMO)).resolves.toBeTruthy()
  })
  test('transfert : arrêté par le titulaire ou l’admin, pas par un autre', async () => {
    const t = await creerTransfert(db, NICOLAS, { deUserId: 'nicolas', versUserId: 'anais', debut: '2026-12-26', fin: '2026-12-28' }, DATE_DEMO)
    expect(await peutVoirContact(db, ANAIS, bernard, le('27'))).toBe(true)
    const err = await interrompreTransfert(db, ANAIS, t.id, DATE_DEMO).catch((e) => e)
    expect(err).toBeInstanceOf(ErreurMetier)
    expect(err.statut).toBe(403)
    await interrompreTransfert(db, NICOLAS, t.id, DATE_DEMO)
    expect(await peutVoirContact(db, ANAIS, bernard, le('27'))).toBe(false)
    expect(await peutVoirContact(db, NICOLAS, bernard, le('27'))).toBe(true)
    const t2 = await creerTransfert(db, NICOLAS, { deUserId: 'nicolas', versUserId: 'anais', debut: '2026-12-29', fin: '2026-12-30' }, DATE_DEMO)
    await expect(interrompreTransfert(db, BRUNO, t2.id, DATE_DEMO)).resolves.toBeTruthy()
    expect((await interrompreTransfert(db, BRUNO, 'inconnu', DATE_DEMO).catch((e) => e)).statut).toBe(404)
  })
  test('transfert : dates incohérentes ou vers soi-même refusés', async () => {
    expect((await creerTransfert(db, BRUNO, { deUserId: 'nicolas', versUserId: 'anais', debut: '2026-12-20', fin: '2026-12-17' }, DATE_DEMO).catch((e) => e)).statut).toBe(400)
    expect((await creerTransfert(db, BRUNO, { deUserId: 'anais', versUserId: 'anais', debut: '2026-12-20', fin: '2026-12-21' }, DATE_DEMO).catch((e) => e)).statut).toBe(400)
  })
})

describe('statistiques', () => {
  test('30 jours, toute l’équipe', async () => {
    const st = await statistiques(db, BRUNO, 30, DATE_DEMO)
    expect(st.devisEnvoyes).toBe(8)
    expect(st.signes).toBe(3)
    expect(st.refus).toBe(1)
    expect(st.transformationPct).toBe(38)
    expect(st.delaiSignatureJours).toBeCloseTo(8.4, 1)
    const signesHt = (await db.devis.findMany({ where: { statut: 'SIGNE' } })).reduce((t, d) => t + d.totalHtCents, 0)
    expect(st.signeHtCents).toBe(signesHt)
    expect(st.montantMoyenHtCents).toBe(Math.round(signesHt / 3))
  })
  test('commercial : limité à son portefeuille', async () => {
    const st = await statistiques(db, ANAIS, 30, le('21')) // hors période du transfert Nicolas → Anaïs
    expect(st.devisEnvoyes).toBeLessThan(8)
    expect(st.signes).toBe(1)
  })
  test('7 jours : seuls les devis récents', async () => {
    const st = await statistiques(db, BRUNO, 7, DATE_DEMO)
    expect(st.devisEnvoyes).toBe(2)
  })
})
