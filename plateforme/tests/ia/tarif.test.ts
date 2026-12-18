import { readFileSync } from 'node:fs'
import path from 'node:path'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import type { PrismaClient } from '@/generated/prisma/client'
import type { IaProvider } from '@/lib/ia/provider'
import { extraireTarif, importerGammes } from '@/lib/ia/tarif'
import { preparerBaseTest } from '../helpers/db'

const XLSX = { nom: 'referentiels.xlsx', mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', contenu: readFileSync(path.resolve(__dirname, '../fixtures/referentiels-ateliers-michel.xlsx')) }
const MAPPING = { colonnes: { ref: 'Ref_Produit', designation: 'Designation', categorie: 'Categorie', fournisseur: 'Fournisseur', prix: 'Prix_Achat_HT', dimensions: 'Dimensions_Standard', largeur: null, hauteur: null, uw: 'Coef_Uw_Thermique', tempsPose: 'Temps_Pose_Heures', coefMarge: 'Coefficient_Marge' } }
const factice = (r: unknown): IaProvider => ({ nom: 'gemini', genererJson: async () => r })
const enPanne: IaProvider = { nom: 'gemini', genererJson: async () => { throw new Error('quota') } }
const csv = (t: string) => ({ nom: 'tarif.csv', mime: 'text/csv', contenu: Buffer.from(t, 'utf8') })

let db: PrismaClient
const BRUNO = { userId: 'bruno', atelierId: 'atelier-michel', role: 'ADMIN' as const }
const ANAIS = { userId: 'anais', atelierId: 'atelier-michel', role: 'COMMERCIAL' as const }
beforeAll(async () => { db = await preparerBaseTest('tarif') }, 120000)
afterAll(async () => { await db?.$disconnect() })

describe('extraction de tarif', () => {
  test('Excel : colonnes associées par l’IA, valeurs lues par le code', async () => {
    const r = await extraireTarif(XLSX, 'K-Line', { provider: factice(MAPPING) })
    expect(r.source).toBe('tableur')
    expect(r.lignes).toHaveLength(14)
    const l = r.lignes.find((x) => x.ref === 'PVC-FEN-CONF-04')!
    expect(l.prixAchatHtCents).toBe(29000)
    expect(l.categorie).toBe('FENETRE')
    expect(l.largeurStdCm).toBeGreaterThan(0)
    expect(l.erreurs).toEqual([])
    expect(r.lignes.filter((x) => x.erreurs.length)).toEqual([]) // volets : le coefficient est un ΔR, pas un Uw
    const seed = new Map((await db.gamme.findMany()).map((g) => [g.ref, g.categorie]))
    expect(r.lignes.map((x) => [x.ref, x.categorie])).toEqual(r.lignes.map((x) => [x.ref, seed.get(x.ref)]))
  })
  test('IA indisponible : correspondance des colonnes par leur nom', async () => {
    const r = await extraireTarif(XLSX, 'K-Line', { provider: enPanne })
    expect(r.lignes).toHaveLength(14)
    expect(r.lignes.find((x) => x.ref === 'PVC-FEN-CONF-04')!.prixAchatHtCents).toBe(29000)
  })
  test('tableur multi-fournisseurs : chaque ligne garde son fournisseur', async () => {
    for (const provider of [factice(MAPPING), enPanne]) {
      const r = await extraireTarif(XLSX, 'K-Line', { provider })
      expect(r.lignes.find((x) => x.ref === 'PVC-FEN-CONF-04')!.fournisseur).toBe('Deceuninck')
      expect(r.lignes.find((x) => x.ref === 'KL-FEN-ALU-01')!.fournisseur).toBe('K-Line')
    }
  })
  test('ligne au prix négatif ou aux cotes absurdes : rejetée', async () => {
    const r = await extraireTarif(csv('Ref;Designation;Prix HT;Largeur;Hauteur;Uw\nA-1;Fenêtre test;-50;120;100;1,3\nA-2;Fenêtre test 2;300;5000;100;9\nA-3;Fenêtre test 3;300;120;100;1,2'), 'Test', { provider: enPanne })
    const [a, b, c] = r.lignes
    expect(a.erreurs).toContain('Prix invalide')
    expect(b.erreurs).toEqual(expect.arrayContaining(['Largeur hors limites (10–999 cm)', 'Uw hors limites (0,5–3)']))
    expect(c.erreurs).toEqual([])
  })
  test('PDF : lu par l’IA (vision), validé de la même façon', async () => {
    const pdf = { nom: 'tarif.pdf', mime: 'application/pdf', contenu: Buffer.from('%PDF-1.4 factice') }
    const r = await extraireTarif(pdf, 'K-Line', { provider: factice({ lignes: [
      { ref: 'KL-TEST-01', designation: 'Fenêtre alu 2 vantaux', categorie: 'FENETRE', prixAchatHt: 512.5, largeurCm: 120, hauteurCm: 125, uw: 1.3, tempsPoseH: 2.5, page: 3 },
      { ref: 'KL-TEST-02', designation: 'Ligne douteuse', categorie: 'INCONNUE', prixAchatHt: 0, largeurCm: null, hauteurCm: null, uw: null, tempsPoseH: null, page: 3 },
    ] }) })
    expect(r.source).toBe('ia')
    expect(r.lignes[0].prixAchatHtCents).toBe(51250)
    expect(r.lignes[0].page).toBe(3)
    expect(r.lignes[1].categorie).toBeNull()
    expect(r.lignes[1].erreurs.length).toBeGreaterThan(0)
  })
  test('PDF et IA en panne : indisponible, aucune ligne', async () => {
    const r = await extraireTarif({ nom: 't.pdf', mime: 'application/pdf', contenu: Buffer.from('%PDF') }, 'K-Line', { provider: enPanne })
    expect(r.source).toBe('indisponible')
    expect(r.lignes).toEqual([])
  })
})

describe('import des gammes', () => {
  test('commercial : refusé (403)', async () => {
    const f = await db.fournisseur.findFirstOrThrow({ where: { nom: 'Deceuninck' } })
    const err = await importerGammes(db, ANAIS, { fournisseurId: f.id, lignes: [] }).catch((e) => e)
    expect(err.statut).toBe(403)
  })
  test('admin : met à jour une gamme existante et en crée une nouvelle (règle m² / minimum)', async () => {
    const f = await db.fournisseur.findFirstOrThrow({ where: { nom: 'Deceuninck' } })
    const avant = await db.gamme.findFirstOrThrow({ where: { ref: 'PVC-FEN-CONF-04' } })
    const r = await importerGammes(db, BRUNO, { fournisseurId: f.id, lignes: [
      { ref: 'PVC-FEN-CONF-04', designation: avant.designation, categorie: 'FENETRE', prixAchatHtCents: 30000, largeurStdCm: avant.largeurStdCm, hauteurStdCm: avant.hauteurStdCm, uw: 1.3, tempsPoseH: avant.tempsPoseH, coefMarge: null },
      { ref: 'DC-NEUF-01', designation: 'Fenêtre PVC 1 vantail', categorie: 'FENETRE', prixAchatHtCents: 20000, largeurStdCm: 100, hauteurStdCm: 100, uw: 1.2, tempsPoseH: 2, coefMarge: 1.5 },
      { ref: 'DC-FAUX-02', designation: 'Fausse', categorie: 'FENETRE', prixAchatHtCents: -1, largeurStdCm: 100, hauteurStdCm: 100, uw: 1.2, tempsPoseH: 2, coefMarge: null },
    ] })
    expect(r).toEqual({ crees: 1, misAJour: 1, rejetees: 1 })
    const maj = await db.gamme.findFirstOrThrow({ where: { ref: 'PVC-FEN-CONF-04' } })
    expect(maj.prixAchatM2Cents).toBe(Math.round(30000 / ((avant.largeurStdCm * avant.hauteurStdCm) / 10000)))
    expect(maj.prixAchatMinCents).toBe(15000)
    expect(maj.coefMarge).toBe(avant.coefMarge)
    const neuf = await db.gamme.findFirstOrThrow({ where: { ref: 'DC-NEUF-01' } })
    expect(neuf.prixAchatM2Cents).toBe(20000)
    expect(neuf.famille).toBe('Fenêtre PVC')
    expect(neuf.source).toContain('Import')
  })
  test('ligne d’un autre fournisseur : rattachée à ce fournisseur ; fournisseur inconnu : rejetée', async () => {
    const kline = await db.fournisseur.findFirstOrThrow({ where: { nom: 'K-Line' } })
    const millet = await db.fournisseur.findFirstOrThrow({ where: { nom: 'Millet Portes & Fenêtres' } })
    const base = { designation: 'Fenêtre bois test', categorie: 'FENETRE' as const, prixAchatHtCents: 40000, largeurStdCm: 100, hauteurStdCm: 120, uw: 1.3, tempsPoseH: 2, coefMarge: null }
    const r = await importerGammes(db, BRUNO, { fournisseurId: kline.id, lignes: [
      { ...base, ref: 'MIL-TEST-01', fournisseur: 'millet portes & fenetres' },
      { ...base, ref: 'XX-TEST-02', fournisseur: 'Fournisseur Inconnu SA' },
      { ...base, ref: 'KL-TEST-03', fournisseur: null },
    ] })
    expect(r).toEqual({ crees: 2, misAJour: 0, rejetees: 1 })
    expect((await db.gamme.findFirstOrThrow({ where: { ref: 'MIL-TEST-01' } })).fournisseurId).toBe(millet.id)
    expect((await db.gamme.findFirstOrThrow({ where: { ref: 'KL-TEST-03' } })).fournisseurId).toBe(kline.id)
    expect(await db.gamme.findFirst({ where: { ref: 'XX-TEST-02' } })).toBeNull()
  })
  test('volet : le coefficient est enregistré comme ΔR', async () => {
    const f = await db.fournisseur.findFirstOrThrow({ where: { nom: 'Bubendorff' } })
    await importerGammes(db, BRUNO, { fournisseurId: f.id, lignes: [
      { ref: 'VR-NEUF-01', designation: 'Volet roulant test', categorie: 'VOLET', prixAchatHtCents: 30000, largeurStdCm: 120, hauteurStdCm: 120, uw: 0.22, tempsPoseH: 2, coefMarge: null },
    ] })
    const v = await db.gamme.findFirstOrThrow({ where: { ref: 'VR-NEUF-01' } })
    expect(v.uw).toBeNull()
    expect(v.deltaR).toBe(0.22)
  })
})
