import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import type { PrismaClient } from '@/generated/prisma/client'
import { actionFiche } from '@/lib/fiche-service'
import { ErreurMetier } from '@/lib/acces'
import { enregistrerReleve } from '@/lib/releve-service'
import type { FicheCalculee } from '@/lib/calcul/types'
import { preparerBaseTest } from '../helpers/db'
import { releveScenario1 } from '../helpers/scenario'

let db: PrismaClient
const BRUNO = { userId: 'bruno', atelierId: 'atelier-michel', role: 'ADMIN' as const }
const DATE = new Date('2026-12-18T10:00:00')
beforeAll(async () => { db = await preparerBaseTest('fiche') }, 120000)
afterAll(async () => { await db?.$disconnect() })

describe('fiche (checkpoint 1)', () => {
  test('calculer : scénario 1', async () => {
    const id = await releveScenario1(db)
    const f = await actionFiche(db, BRUNO, id, { action: 'calculer' }, DATE)
    expect((f.resultat as unknown as FicheCalculee).totalHtCents).toBe(211049)
    expect(f.version).toBe(1)
    expect(f.decision).toBe('EN_ATTENTE')
  })

  test('corriger : valeur vide ou 0 = garder la valeur calculée', async () => {
    const id = await releveScenario1(db)
    await actionFiche(db, BRUNO, id, { action: 'calculer' }, DATE)
    const f = await actionFiche(db, BRUNO, id, { action: 'corriger', nbPoseurs: 0, heures: 12 }, DATE)
    const r = f.resultat as unknown as FicheCalculee
    expect(f.version).toBe(2)
    expect(r.nbPoseurs).toBe(3)
    expect(r.moCents).toBe(66000)
  })

  test('option incompatible refusée', async () => {
    const id = await releveScenario1(db)
    const moteur = await db.option.findFirstOrThrow({ where: { libelle: 'Moteur radio io' } })
    const o = await db.ouvrage.findFirstOrThrow({ where: { releveId: id, gammeRef: 'PVC-FEN-CONF-04' } })
    await db.ouvrage.update({ where: { id: o.id }, data: { optionsIds: moteur.id } })
    const err = await actionFiche(db, BRUNO, id, { action: 'calculer' }, DATE).catch((e) => e)
    expect(err).toBeInstanceOf(ErreurMetier)
    expect(err.code).toBe('OPTION_INCOMPATIBLE')
  })

  test('option compatible ajoutée au prix unitaire', async () => {
    const id = await releveScenario1(db)
    const vitrage = await db.option.findFirstOrThrow({ where: { libelle: 'Vitrage phonique' } })
    const o = await db.ouvrage.findFirstOrThrow({ where: { releveId: id, gammeRef: 'PVC-FEN-CONF-04' } })
    await db.ouvrage.update({ where: { id: o.id }, data: { optionsIds: vitrage.id } })
    const f = await actionFiche(db, BRUNO, id, { action: 'calculer' }, DATE)
    expect((f.resultat as unknown as FicheCalculee).lignes[0].puHtCents).toBe(41324 + 6000)
  })

  test('valider : devis créé au statut PRET avec numéro suivant', async () => {
    const id = await releveScenario1(db)
    await actionFiche(db, BRUNO, id, { action: 'calculer' }, DATE)
    const f = await actionFiche(db, BRUNO, id, { action: 'valider' }, DATE)
    expect(f.decision).toBe('VALIDEE')
    const d = await db.devis.findUniqueOrThrow({ where: { ficheId: f.id } })
    expect(d.statut).toBe('PRET')
    expect(d.numero).toMatch(/^DEV-2612-0(39|4\d)$/)
    expect(d.totalHtCents).toBe(211049)
  })

  test('rejeter : aucun devis', async () => {
    const id = await releveScenario1(db)
    await actionFiche(db, BRUNO, id, { action: 'calculer' }, DATE)
    const f = await actionFiche(db, BRUNO, id, { action: 'rejeter', commentaire: 'Client injoignable' }, DATE)
    expect(f.decision).toBe('REJETEE')
    expect(await db.devis.findUnique({ where: { ficheId: f.id } })).toBeNull()
  })

  test('calculer refusé si un ouvrage n’est pas confirmé ou sans cotes', async () => {
    const id = await releveScenario1(db)
    const o = await db.ouvrage.findFirstOrThrow({ where: { releveId: id } })
    await db.ouvrage.update({ where: { id: o.id }, data: { confirme: false } })
    const err = await actionFiche(db, BRUNO, id, { action: 'calculer' }, DATE).catch((e) => e)
    expect(err).toBeInstanceOf(ErreurMetier)
    expect(err.code).toBe('COTES_A_VERIFIER')
    await db.ouvrage.update({ where: { id: o.id }, data: { confirme: true, largeurCm: null } })
    const err2 = await actionFiche(db, BRUNO, id, { action: 'calculer' }, DATE).catch((e) => e)
    expect(err2.code).toBe('COTES_A_VERIFIER')
  })

  test('valider refusé si un ouvrage a été dé-confirmé après le calcul', async () => {
    const id = await releveScenario1(db)
    await actionFiche(db, BRUNO, id, { action: 'calculer' }, DATE)
    const o = await db.ouvrage.findFirstOrThrow({ where: { releveId: id } })
    await db.ouvrage.update({ where: { id: o.id }, data: { confirme: false } })
    const err = await actionFiche(db, BRUNO, id, { action: 'valider' }, DATE).catch((e) => e)
    expect(err.code).toBe('COTES_A_VERIFIER')
    const fiche = await db.fiche.findFirstOrThrow({ where: { releveId: id } })
    expect(fiche.decision).toBe('EN_ATTENTE')
  })

  test('valider refusé si le relevé a changé après le calcul', async () => {
    const id = await releveScenario1(db)
    const f = await actionFiche(db, BRUNO, id, { action: 'calculer' }, DATE)
    await new Promise((r) => setTimeout(r, 10))
    await enregistrerReleve(db, BRUNO, id, { notes: 'Ajout : volet roulant cuisine' })
    const err = await actionFiche(db, BRUNO, id, { action: 'valider' }, DATE).catch((e) => e)
    expect(err.code).toBe('FICHE_PERIMEE')
    expect(await db.devis.findUnique({ where: { ficheId: f.id } })).toBeNull()
  })

  test('trajet manuel incomplet (km ou minutes à 0) : considéré comme non calculé', async () => {
    const id = await releveScenario1(db)
    await enregistrerReleve(db, BRUNO, id, { contexte: { trajet: { minutes: 45, km: 0 }, trajetCalcule: false } })
    const r = await db.releve.findUniqueOrThrow({ where: { id } })
    expect((r.contexte as { trajet: unknown }).trajet).toBeNull()
    const f = await actionFiche(db, BRUNO, id, { action: 'calculer' }, DATE)
    expect((f.resultat as unknown as FicheCalculee).alertes.map((a) => a.code)).toContain('TRAJET_NON_CALCULE')
  })

  test('le PATCH du relevé ne peut pas forcer l’étape par le contexte', async () => {
    const contact = await db.contact.findFirstOrThrow({ where: { responsableId: 'bruno' } })
    const r = await db.releve.create({ data: { atelierId: 'atelier-michel', contactId: contact.id, auteurId: 'bruno', statut: 'BROUILLON', photos: [], contexte: { etape: 1 } } })
    await enregistrerReleve(db, BRUNO, r.id, { contexte: { etape: 6 } as never })
    const apres = await db.releve.findUniqueOrThrow({ where: { id: r.id } })
    expect((apres.contexte as { etape: number }).etape).toBe(1)
  })

  test('baie K-Line à prix à confirmer : demande fournisseur créée à la validation', async () => {
    const id = await releveScenario1(db)
    await db.ouvrage.create({ data: { releveId: id, ordre: 2, gammeRef: 'KL-BAIE-XL-16', designation: 'Baie', quantite: 1, largeurCm: 238, hauteurCm: 214, confirme: true } })
    await actionFiche(db, BRUNO, id, { action: 'calculer' }, DATE)
    const f = await actionFiche(db, BRUNO, id, { action: 'valider' }, DATE)
    const d = await db.devis.findUniqueOrThrow({ where: { ficheId: f.id } })
    expect(await db.demandePrix.count({ where: { devisId: d.id } })).toBe(1)
  })
})
