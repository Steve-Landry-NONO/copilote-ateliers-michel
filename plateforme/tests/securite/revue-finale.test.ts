/* Correctifs de la revue finale : stockage des fichiers, limiteur de connexion, adresses fictives. */
import { existsSync } from 'node:fs'
import path from 'node:path'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import type { PrismaClient } from '@/generated/prisma/client'
import { authentifier, definirMotDePasse, viderLimiteur } from '@/lib/auth'
import { destinataireEffectif, verifierAdresse } from '@/lib/email'
import { creerReleve, enregistrerFichier, lireFichierReleve } from '@/lib/releve-service'
import { preparerBaseTest } from '../helpers/db'

let db: PrismaClient
const BRUNO = { userId: 'bruno', atelierId: 'atelier-michel', role: 'ADMIN' as const }
const ANAIS = { userId: 'anais', atelierId: 'atelier-michel', role: 'COMMERCIAL' as const }
const NICOLAS = { userId: 'nicolas', atelierId: 'atelier-michel', role: 'COMMERCIAL' as const }
const MDP = 'Atelier-Demo-2026!'
const T0 = new Date('2026-12-18T09:00:00')
const racine = () => path.resolve(process.env.STOCKAGE_DIR || path.join(process.cwd(), 'storage'))

beforeAll(async () => {
  db = await preparerBaseTest('revue-finale')
  await definirMotDePasse(db, 'anais', MDP)
}, 120000)
afterAll(async () => { await db?.$disconnect() })

describe('stockage des fichiers du relevé', () => {
  test('aucun fichier écrit dans le relevé d’un collègue', async () => {
    const id = await creerReleve(db, NICOLAS, {})
    await expect(enregistrerFichier(db, ANAIS, id, 'x.jpg', 'image/jpeg', Buffer.from('X'))).rejects.toMatchObject({ statut: 404 })
    expect(existsSync(path.join(racine(), ANAIS.atelierId, id))).toBe(false)
  })

  test('identifiant de relevé malformé refusé avant toute écriture', async () => {
    await expect(enregistrerFichier(db, BRUNO, '../../evasion', 'x.jpg', 'image/jpeg', Buffer.from('X'))).rejects.toMatchObject({ statut: 404 })
    expect(existsSync(path.join(racine(), 'evasion'))).toBe(false)
  })

  test('lecture : seuls les fichiers rattachés au relevé sont servis', async () => {
    const id = await creerReleve(db, BRUNO, {})
    const p = await enregistrerFichier(db, BRUNO, id, 'notes.jpg', 'image/jpeg', Buffer.from('PHOTO'))
    await db.releve.update({ where: { id }, data: { photos: [p] as object[] } })
    const f = await lireFichierReleve(db, BRUNO, p.chemin.split('/'))
    expect(f.mime).toBe('image/jpeg')
    expect(Buffer.from(f.contenu).toString()).toBe('PHOTO')
    await expect(lireFichierReleve(db, BRUNO, [BRUNO.atelierId, id, '..', 'devis', 'x.pdf'])).rejects.toMatchObject({ statut: 404 })
    await expect(lireFichierReleve(db, BRUNO, [BRUNO.atelierId, id, 'inconnu.jpg'])).rejects.toMatchObject({ statut: 404 })
  })
})

describe('limiteur de connexion', () => {
  test('changer d’IP ne contourne pas le blocage d’un compte', async () => {
    viderLimiteur()
    for (let i = 0; i < 5; i++) {
      await expect(authentifier(db, { email: 'anais@ateliers-michel.example', motDePasse: 'faux-mdp-xx', ip: `10.0.0.${i}` }, T0)).rejects.toMatchObject({ code: 'IDENTIFIANTS' })
    }
    await expect(authentifier(db, { email: 'anais@ateliers-michel.example', motDePasse: MDP, ip: '10.0.0.99' }, T0)).rejects.toMatchObject({ code: 'BLOQUE' })
  })

  test('une rafale parallèle ne dépasse pas 5 essais vérifiés', async () => {
    viderLimiteur()
    const r = await Promise.allSettled(Array.from({ length: 12 }, () =>
      authentifier(db, { email: 'anais@ateliers-michel.example', motDePasse: 'faux-mdp-xx', ip: '1.2.3.4' }, T0)))
    const codes = r.map((x) => (x.status === 'rejected' ? (x.reason as { code: string }).code : 'OK'))
    expect(codes.filter((c) => c === 'IDENTIFIANTS').length).toBeLessThanOrEqual(5)
    expect(codes.filter((c) => c === 'BLOQUE').length).toBeGreaterThanOrEqual(7)
    viderLimiteur()
  })
})

describe('adresses e-mail', () => {
  const C = { hote: 'h', port: 465, utilisateur: 'u', motDePasse: 'p', expediteur: 'e' }
  test('domaines fictifs bloqués même avec point final ou sous-domaine', () => {
    for (const a of ['a@exemple.fr.', 'x@mail.exemple.fr', 'x@foo.example.com', 'X@EXEMPLE.FR']) {
      expect(() => destinataireEffectif(a, C), a).toThrow(/fictive/i)
    }
    expect(destinataireEffectif('client@orange.fr', C)).toBe('client@orange.fr')
  })
  test('plusieurs destinataires refusés', () => {
    for (const a of ['a,b@vrai.com', 'a;b@vrai.com', '<a@vrai.com>', '"a"@vrai.com']) expect(() => verifierAdresse(a), a).toThrow()
  })
})
