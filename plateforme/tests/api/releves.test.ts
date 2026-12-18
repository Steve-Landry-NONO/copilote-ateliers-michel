import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import type { PrismaClient } from '@/generated/prisma/client'
import { analyserLeReleve, creerReleve, enregistrerFichier, enregistrerReleve, lireReleve, ErreurMetier } from '@/lib/releve-service'
import type { FichierIa, IaProvider } from '@/lib/ia/provider'
import { preparerBaseTest } from '../helpers/db'

let db: PrismaClient
const BRUNO = { userId: 'bruno', atelierId: 'atelier-michel', role: 'ADMIN' as const }
const ANAIS = { userId: 'anais', atelierId: 'atelier-michel', role: 'COMMERCIAL' as const }
const memoire = () => { const m = new Map<string, unknown>(); return { lire: async (k: string) => m.get(k) ?? null, ecrire: async (k: string, v: unknown) => { m.set(k, v) } } }
const ia = (reponse: unknown): IaProvider => ({ nom: 'gemini', genererJson: async () => reponse })
const IA_S1 = { ouvrages: [
  { reference: 'PVC-FEN-CONF-04', designation: 'Fenêtre PVC 2 vantaux', quantite: 2, largeurCm: 125, hauteurCm: 120, extrait: '2 fenêtres PVC 1250 x 1200' },
  { reference: 'PVC-PORTE-FEN-05', designation: 'Porte-fenêtre PVC', quantite: 1, largeurCm: null, hauteurCm: 213, extrait: 'porte-fenêtre ?? x 213' },
], contexte: { deposeTotale: false, etage: 3, sansAscenseur: true, nbPoseurs: 3 }, incertitudes: ['largeur porte-fenêtre illisible'], transcription: 'notes' }

beforeAll(async () => { db = await preparerBaseTest('releves') }, 120000)
afterAll(async () => { await db?.$disconnect() })

async function nouveauReleve() {
  const id = await creerReleve(db, BRUNO, {})
  await enregistrerReleve(db, BRUNO, id, { client: { prenom: 'Marine', nom: 'Test', telephone: '', email: '', adresse: '12 rue Plantagenêt, 49100 Angers' }, contexte: { intervention: 'DEPOSE_TOTALE', logementPlus2Ans: true } })
  return id
}

describe('relevé de chantier', () => {
  test('depuis une visite : client pré-rempli', async () => {
    const visite = await db.visite.findFirstOrThrow({ where: { titre: { contains: 'Luc Pasquier' } } })
    const id = await creerReleve(db, BRUNO, { visiteId: visite.id })
    const r = await lireReleve(db, BRUNO, id)
    expect(r.contact?.nom).toBe('Pasquier')
  })

  test('analyse IA : ouvrages créés non confirmés, le formulaire prime sur l’IA', async () => {
    const id = await nouveauReleve()
    const a = await analyserLeReleve(db, BRUNO, id, { notes: 'notes', fichiers: [] }, { provider: ia(IA_S1), cache: memoire() })
    expect(a.source).toBe('ia')
    const r = await lireReleve(db, BRUNO, id)
    expect(r.ouvrages).toHaveLength(2)
    expect(r.ouvrages.every((o) => !o.confirme)).toBe(true)
    expect(r.releve.contexte.intervention).toBe('DEPOSE_TOTALE')
    expect(r.releve.contexte.etage).toBe(3)
    expect(r.releve.contexte.nbPoseurs).toBe(3)
  })

  test('passage aux options refusé tant qu’une cote n’est pas vérifiée', async () => {
    const id = await nouveauReleve()
    await analyserLeReleve(db, BRUNO, id, { notes: 'notes 2', fichiers: [] }, { provider: ia(IA_S1), cache: memoire() })
    await expect(enregistrerReleve(db, BRUNO, id, { etape: 4 })).rejects.toThrow(ErreurMetier)
    const { ouvrages } = await lireReleve(db, BRUNO, id)
    await enregistrerReleve(db, BRUNO, id, { ouvrages: ouvrages.map((o) => ({ ...o, largeurCm: o.largeurCm ?? 120, confirme: true })) })
    await expect(enregistrerReleve(db, BRUNO, id, { etape: 4 })).resolves.toBeUndefined()
  })

  test('nouvelle analyse : les photos et le mémo déjà déposés sont renvoyés à l’IA', async () => {
    const id = await nouveauReleve()
    const photo = await enregistrerFichier(db, BRUNO, id, 'notes.jpg', 'image/jpeg', Buffer.from('PHOTO-1'))
    const memo = await enregistrerFichier(db, BRUNO, id, 'memo.webm', 'audio/webm', Buffer.from('MEMO-1'))
    const premier = [{ mime: 'image/jpeg', base64: Buffer.from('PHOTO-1').toString('base64') }, { mime: 'audio/webm', base64: Buffer.from('MEMO-1').toString('base64') }]
    await analyserLeReleve(db, BRUNO, id, { notes: 'n1', fichiers: premier, photos: [photo], memo }, { provider: ia(IA_S1), cache: memoire() })
    let recus: FichierIa[] = []
    const espion: IaProvider = { nom: 'gemini', genererJson: async (p) => { recus = p.fichiers ?? []; return IA_S1 } }
    await analyserLeReleve(db, BRUNO, id, { notes: 'n2 corrigées', fichiers: [] }, { provider: espion, cache: memoire() })
    expect(recus.map((f) => Buffer.from(f.base64, 'base64').toString()).sort()).toEqual(['MEMO-1', 'PHOTO-1'])
  })

  test('IA indisponible : rien n’est perdu, aucun ouvrage', async () => {
    const id = await nouveauReleve()
    const panne: IaProvider = { nom: 'gemini', genererJson: async () => { throw new Error('quota') } }
    const a = await analyserLeReleve(db, BRUNO, id, { notes: 'mes notes manuscrites', fichiers: [] }, { provider: panne, cache: memoire() })
    expect(a.source).toBe('indisponible')
    const r = await lireReleve(db, BRUNO, id)
    expect(r.ouvrages).toHaveLength(0)
    expect(r.releve.notes).toBe('mes notes manuscrites')
  })

  test('un commercial ne lit pas le relevé d’un autre portefeuille', async () => {
    const id = await nouveauReleve()
    await expect(lireReleve(db, ANAIS, id)).rejects.toThrow(ErreurMetier)
  })
})
