import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import type { PrismaClient } from '@/generated/prisma/client'
import { ErreurMetier } from '@/lib/acces'
import { agendaV9, decalageSemaine, donneesPlanification, planifierVisiteV9, releveEffectue } from '@/lib/agenda'
import { ficheVisite } from '@/lib/contacts'
import { DATE_DEMO, preparerBaseTest } from '../helpers/db'

let db: PrismaClient
const BRUNO = { userId: 'bruno', atelierId: 'atelier-michel', role: 'ADMIN' as const }
const ANAIS = { userId: 'anais', atelierId: 'atelier-michel', role: 'COMMERCIAL' as const }
const NICOLAS = { userId: 'nicolas', atelierId: 'atelier-michel', role: 'COMMERCIAL' as const }
beforeAll(async () => { db = await preparerBaseTest('c-agenda') }, 120000)
afterAll(async () => { await db?.$disconnect() })

const id = async (nom: string) => (await db.contact.findFirstOrThrow({ where: { nom } })).id
const resume = (a: Awaited<ReturnType<typeof agendaV9>>) => a.jours.flatMap((j) => j.evenements.map((e) => `${j.date} ${e.heure} ${e.label} ${e.nom}`))

describe('agenda de la semaine', () => {
  test('Bruno : visites planifiées, rappels à 08:30, du lundi au samedi, triés par heure', async () => {
    const a = await agendaV9(db, BRUNO, {}, DATE_DEMO)
    expect(a.jours.map((j) => j.date)).toEqual(['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19'])
    expect(a.jours.map((j) => j.aujourdHui)).toEqual([false, false, false, true, false, false])
    expect(resume(a)).toEqual([
      '2026-12-14 08:30 Rappel Marine Dupont',
      '2026-12-17 09:30 Visite Luc Pasquier',
      '2026-12-17 11:00 Visite Marie Leroy',
      '2026-12-17 16:00 Visite Inès Richard',
      '2026-12-18 08:30 Rappel Ana Rouxel',
    ])
    expect(a.jours[3].evenements[0]).toMatchObject({ type: 1, contactId: await id('Pasquier') })
    expect(a.jours[0].evenements[0].type).toBe(3)
  })
  test('contrôle d’accès : chaque commercial ne voit que son portefeuille', async () => {
    expect(resume(await agendaV9(db, ANAIS, {}, DATE_DEMO))).toEqual(['2026-12-14 08:30 Rappel Marine Dupont', '2026-12-17 11:00 Visite Marie Leroy'])
    expect(resume(await agendaV9(db, NICOLAS, {}, DATE_DEMO))).toEqual(['2026-12-18 08:30 Rappel Ana Rouxel'])
  })
  test('Bruno filtre un portefeuille (scopeBar) ; un commercial ne peut pas', async () => {
    expect(resume(await agendaV9(db, BRUNO, { responsable: 'anais' }, DATE_DEMO))).toEqual(['2026-12-14 08:30 Rappel Marine Dupont', '2026-12-17 11:00 Visite Marie Leroy'])
    expect(resume(await agendaV9(db, NICOLAS, { responsable: 'anais' }, DATE_DEMO))).toEqual(['2026-12-18 08:30 Rappel Ana Rouxel'])
  })
  test('semaine précédente : rappel du 11/12 ; pose affichée à son heure', async () => {
    const d = await db.devis.findFirstOrThrow({ where: { numero: 'DEV-2612-037' } })
    await db.devis.update({ where: { id: d.id }, data: { poseLe: new Date('2026-12-09T14:00:00') } })
    expect(resume(await agendaV9(db, BRUNO, { decalage: -1 }, DATE_DEMO))).toEqual(['2026-12-09 14:00 Pose Lucas Bernard', '2026-12-11 08:30 Rappel Sophie Marchand'])
  })
  test('décalage de semaine vers une date', () => {
    expect(decalageSemaine('2026-12-19', DATE_DEMO)).toBe(0)
    expect(decalageSemaine('2026-12-21', DATE_DEMO)).toBe(1)
    expect(decalageSemaine('2026-12-07', DATE_DEMO)).toBe(-1)
  })
})

describe('planifier une visite (book8)', () => {
  test('données : contacts ouverts et familles du catalogue', async () => {
    const p = await donneesPlanification(db, BRUNO, DATE_DEMO)
    expect(p.contacts.map((c) => c.nom)).toEqual(['Leroy', 'Pasquier', 'Richard', 'Robin', 'Simon'])
    expect(p.familles.slice(0, 4)).toEqual(['Fenêtre PVC', 'Baie aluminium', 'Porte-fenêtre PVC', 'Volet roulant'])
    expect((await donneesPlanification(db, NICOLAS, DATE_DEMO)).contacts.map((c) => c.nom)).toEqual(['Robin'])
  })
  const base = { date: '2026-12-19', heure: '10:00', famille: 'Fenêtre PVC', quantite: 2 }
  test('dimanche ou quantité non entière positive : refusé', async () => {
    const simon = await id('Simon')
    for (const e of [{ ...base, date: '2026-12-20' }, { ...base, quantite: 0 }, { ...base, quantite: 1.5 }]) {
      const err = await planifierVisiteV9(db, BRUNO, { contactId: simon, ...e }, DATE_DEMO).catch((x) => x)
      expect(err).toBeInstanceOf(ErreurMetier)
      expect(err.message).toBe('Choisissez un jour du lundi au samedi et une quantité entière positive.')
    }
  })
  test('date passée : refusée', async () => {
    const err = await planifierVisiteV9(db, BRUNO, { contactId: await id('Simon'), ...base, date: '2026-12-16' }, DATE_DEMO).catch((x) => x)
    expect(err).toBeInstanceOf(ErreurMetier)
  })
  test('même commercial, même date, même heure : refusé', async () => {
    const err = await planifierVisiteV9(db, BRUNO, { contactId: await id('Simon'), ...base, date: '2026-12-17', heure: '09:30' }, DATE_DEMO).catch((x) => x)
    expect(err.message).toBe('Ce commercial a déjà une visite à cette heure.')
  })
  test('autre commercial à la même heure : accepté', async () => {
    const v = await planifierVisiteV9(db, BRUNO, { contactId: await id('Simon'), ...base, date: '2026-12-17', heure: '11:00' }, DATE_DEMO)
    expect(v.date).toBe('2026-12-17')
  })
  test('contrôle d’accès', async () => {
    expect((await planifierVisiteV9(db, ANAIS, { contactId: await id('Simon'), ...base }, DATE_DEMO).catch((x) => x)).statut).toBe(404)
  })
  test('enregistre famille et quantité, déplace la visite existante sans en créer une autre', async () => {
    const simon = await id('Simon')
    const v = await planifierVisiteV9(db, BRUNO, { contactId: simon, ...base, famille: 'Volet roulant', quantite: 3 }, DATE_DEMO)
    expect(v).toMatchObject({ date: '2026-12-19', decalage: 0 })
    const visites = await db.visite.findMany({ where: { contactId: simon, type: 'VISITE' } })
    expect(visites).toHaveLength(1)
    expect(visites[0]).toMatchObject({ famille: 'Volet roulant', quantite: 3 })
    expect(visites[0].debut).toEqual(new Date('2026-12-19T10:00:00'))
    expect(resume(await agendaV9(db, BRUNO, {}, DATE_DEMO))).toContain('2026-12-19 10:00 Visite Léa Simon')
    const loin = await planifierVisiteV9(db, BRUNO, { contactId: simon, ...base, date: '2026-12-29' }, DATE_DEMO)
    expect(loin.decalage).toBe(2)
  })
  test('famille inconnue : refusée', async () => {
    expect(await planifierVisiteV9(db, BRUNO, { contactId: await id('Simon'), ...base, famille: 'Fusée' }, DATE_DEMO).catch((x) => x)).toBeInstanceOf(ErreurMetier)
  })
})

describe('relevé effectué (done6)', () => {
  test('crée le relevé depuis la visite ; la visite quitte l’agenda', async () => {
    const pasquier = await id('Pasquier')
    expect((await releveEffectue(db, NICOLAS, pasquier, DATE_DEMO).catch((x) => x)).statut).toBe(404)
    const releveId = await releveEffectue(db, BRUNO, pasquier, DATE_DEMO)
    const r = await db.releve.findUniqueOrThrow({ where: { id: releveId } })
    expect(r.visiteId).toBe((await db.visite.findFirstOrThrow({ where: { contactId: pasquier, type: 'VISITE' } })).id)
    expect(await ficheVisite(db, BRUNO, pasquier, DATE_DEMO)).toMatchObject({ phase: 2, releveId, action: 'Préparer le devis' })
    expect(resume(await agendaV9(db, BRUNO, {}, DATE_DEMO))).not.toContain('2026-12-17 09:30 Visite Luc Pasquier')
  })
  test('sans visite planifiée : refusé', async () => {
    const c = await db.contact.create({ data: { atelierId: 'atelier-michel', prenom: 'A', nom: 'B', telephone: '0102030405', email: 'a@b.fr', adresse: 'x', ville: 'y', responsableId: 'bruno' } })
    expect(await releveEffectue(db, BRUNO, c.id, DATE_DEMO).catch((x) => x)).toBeInstanceOf(ErreurMetier)
  })
})
