import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import type { PrismaClient } from '@/generated/prisma/client'
import { authentifier, changerMotDePasse, definirMotDePasse, gererAcces, sessionValide, viderLimiteur } from '@/lib/auth'
import { hacherMotDePasse, verifierMotDePasse } from '@/lib/mot-de-passe'
import { decoderJeton, encoderJeton } from '@/lib/session-jeton'
import { preparerBaseTest } from './helpers/db'

let db: PrismaClient
const MDP = 'Atelier-Demo-2026!'
const T0 = new Date('2026-12-18T09:00:00')
beforeAll(async () => {
  db = await preparerBaseTest('auth')
  for (const id of ['bruno', 'anais', 'nicolas']) await definirMotDePasse(db, id, MDP)
}, 120000)
afterAll(async () => { await db?.$disconnect() })

describe('mot de passe', () => {
  test('empreinte salée : deux empreintes différentes, vérification correcte', async () => {
    const a = await hacherMotDePasse('un-secret-long')
    const b = await hacherMotDePasse('un-secret-long')
    expect(a).not.toBe(b)
    expect(a).toMatch(/^scrypt\$/)
    expect(await verifierMotDePasse('un-secret-long', a)).toBe(true)
    expect(await verifierMotDePasse('un-secret-lonG', a)).toBe(false)
    expect(await verifierMotDePasse('x', 'pas-une-empreinte')).toBe(false)
  })
})

describe('connexion', () => {
  test('e-mail (casse indifférente) et bon mot de passe : session avec rôle et version', async () => {
    viderLimiteur()
    const s = await authentifier(db, { email: '  Bruno@Ateliers-Michel.example ', motDePasse: MDP, ip: '1.1.1.1' }, T0)
    expect(s).toMatchObject({ userId: 'bruno', atelierId: 'atelier-michel', role: 'ADMIN', v: 0 })
    expect((await db.utilisateur.findUniqueOrThrow({ where: { id: 'bruno' } })).derniereConnexion).toEqual(T0)
  })

  test('mauvais mot de passe ou e-mail inconnu : même erreur générique', async () => {
    viderLimiteur()
    await expect(authentifier(db, { email: 'bruno@ateliers-michel.example', motDePasse: 'faux', ip: '1.1.1.1' }, T0)).rejects.toMatchObject({ code: 'IDENTIFIANTS', statut: 401 })
    await expect(authentifier(db, { email: 'inconnu@x.fr', motDePasse: MDP, ip: '1.1.1.1' }, T0)).rejects.toMatchObject({ code: 'IDENTIFIANTS', statut: 401 })
  })

  test('5 échecs : compte bloqué 15 minutes, même avec le bon mot de passe', async () => {
    viderLimiteur()
    for (let i = 0; i < 5; i++) {
      await expect(authentifier(db, { email: 'anais@ateliers-michel.example', motDePasse: 'faux', ip: '2.2.2.2' }, T0)).rejects.toMatchObject({ code: 'IDENTIFIANTS' })
    }
    await expect(authentifier(db, { email: 'anais@ateliers-michel.example', motDePasse: MDP, ip: '2.2.2.2' }, T0)).rejects.toMatchObject({ code: 'BLOQUE', statut: 429 })
    const plusTard = new Date(T0.getTime() + 16 * 60000)
    await expect(authentifier(db, { email: 'anais@ateliers-michel.example', motDePasse: MDP, ip: '2.2.2.2' }, plusTard)).resolves.toMatchObject({ userId: 'anais' })
  })

  test('compte désactivé : refusé', async () => {
    viderLimiteur()
    await db.utilisateur.update({ where: { id: 'nicolas' }, data: { actif: false } })
    await expect(authentifier(db, { email: 'nicolas@ateliers-michel.example', motDePasse: MDP, ip: '3.3.3.3' }, T0)).rejects.toMatchObject({ code: 'IDENTIFIANTS' })
    await db.utilisateur.update({ where: { id: 'nicolas' }, data: { actif: true } })
  })
})

describe('validité de la session', () => {
  test('le rôle vient de la base, pas du jeton', async () => {
    await db.utilisateur.update({ where: { id: 'anais' }, data: { role: 'ADMIN' } })
    const s = await sessionValide(db, { userId: 'anais', atelierId: 'atelier-michel', role: 'COMMERCIAL', v: 0 })
    expect(s?.role).toBe('ADMIN')
    await db.utilisateur.update({ where: { id: 'anais' }, data: { role: 'COMMERCIAL' } })
  })
  test('version périmée, compte désactivé ou supprimé : session refusée', async () => {
    expect(await sessionValide(db, { userId: 'bruno', atelierId: 'atelier-michel', role: 'ADMIN', v: 7 })).toBeNull()
    expect(await sessionValide(db, { userId: 'fantome', atelierId: 'atelier-michel', role: 'ADMIN', v: 0 })).toBeNull()
  })
  test('jeton expiré : refusé au décodage', () => {
    const j = encoderJeton({ userId: 'u', atelierId: 'a', role: 'ADMIN', v: 0, exp: Date.now() - 1000 }, 's')
    expect(decoderJeton(j, 's')).toBeNull()
  })
})

describe('changement de mot de passe', () => {
  test('ancien mot de passe exigé, 10 caractères minimum, autres sessions révoquées', async () => {
    viderLimiteur()
    const s = { userId: 'nicolas', atelierId: 'atelier-michel', role: 'COMMERCIAL' as const, v: 0 }
    await expect(changerMotDePasse(db, s, { actuel: 'faux', nouveau: 'nouveau-mot-de-passe' })).rejects.toMatchObject({ code: 'MOT_DE_PASSE_ACTUEL' })
    await expect(changerMotDePasse(db, s, { actuel: MDP, nouveau: 'court' })).rejects.toMatchObject({ code: 'MOT_DE_PASSE_FAIBLE' })
    const nouvelle = await changerMotDePasse(db, s, { actuel: MDP, nouveau: 'nouveau-mot-de-passe' })
    expect(nouvelle.v).toBe(1)
    expect(await sessionValide(db, s)).toBeNull()
    await expect(authentifier(db, { email: 'nicolas@ateliers-michel.example', motDePasse: 'nouveau-mot-de-passe', ip: '4.4.4.4' }, T0)).resolves.toMatchObject({ v: 1 })
  })
})

describe('gestion des accès par l’administrateur', () => {
  const BRUNO = { userId: 'bruno', atelierId: 'atelier-michel', role: 'ADMIN' as const, v: 0 }
  const ANAIS = { userId: 'anais', atelierId: 'atelier-michel', role: 'COMMERCIAL' as const, v: 0 }
  test('réservé à l’administrateur', async () => {
    await expect(gererAcces(db, ANAIS, 'nicolas', 'desactiver')).rejects.toMatchObject({ statut: 403 })
  })
  test('l’administrateur ne peut pas se désactiver lui-même', async () => {
    await expect(gererAcces(db, BRUNO, 'bruno', 'desactiver')).rejects.toMatchObject({ code: 'SOI_MEME' })
  })
  test('désactiver révoque les sessions ; réactiver rouvre la connexion', async () => {
    const avant = await db.utilisateur.findUniqueOrThrow({ where: { id: 'anais' } })
    await gererAcces(db, BRUNO, 'anais', 'desactiver')
    expect(await sessionValide(db, { ...ANAIS, v: avant.versionSession })).toBeNull()
    await gererAcces(db, BRUNO, 'anais', 'reactiver')
    const apres = await db.utilisateur.findUniqueOrThrow({ where: { id: 'anais' } })
    expect(apres.actif).toBe(true)
    expect(apres.versionSession).toBe(avant.versionSession + 1)
  })
  test('déconnecter partout : version incrémentée', async () => {
    const avant = await db.utilisateur.findUniqueOrThrow({ where: { id: 'bruno' } })
    await gererAcces(db, BRUNO, 'bruno', 'deconnecter')
    expect((await db.utilisateur.findUniqueOrThrow({ where: { id: 'bruno' } })).versionSession).toBe(avant.versionSession + 1)
  })
})
