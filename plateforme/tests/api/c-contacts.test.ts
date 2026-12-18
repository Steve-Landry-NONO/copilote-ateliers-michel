import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import type { PrismaClient } from '@/generated/prisma/client'
import { ErreurMetier } from '@/lib/acces'
import { classerSansSuite, contactsOuverts, creerContactV9, donneesFormulaireContact, ficheVisite, modifierContactV9, villeDepuisAdresse } from '@/lib/contacts'
import { DATE_DEMO, preparerBaseTest } from '../helpers/db'

let db: PrismaClient
const BRUNO = { userId: 'bruno', atelierId: 'atelier-michel', role: 'ADMIN' as const }
const ANAIS = { userId: 'anais', atelierId: 'atelier-michel', role: 'COMMERCIAL' as const }
const NICOLAS = { userId: 'nicolas', atelierId: 'atelier-michel', role: 'COMMERCIAL' as const }
beforeAll(async () => { db = await preparerBaseTest('c-contacts') }, 120000)
afterAll(async () => { await db?.$disconnect() })

const id = async (nom: string) => (await db.contact.findFirstOrThrow({ where: { nom } })).id
const saisie = { prenom: 'Jeanne', nom: 'Essai', telephone: '06 12 34 56 78', email: 'jeanne.essai@exemple.fr', adresse: '1 rue Toussaint, 49100 Angers', origine: 'Salon' }

describe('ville déduite de l’adresse', () => {
  test('code postal + ville', () => {
    expect(villeDepuisAdresse('18 rue Bressigny, 49100 Angers')).toBe('Angers')
    expect(villeDepuisAdresse('2 rue de la Garenne 49240 Avrillé')).toBe('Avrillé')
    expect(villeDepuisAdresse('Lieu-dit Le Bourg, Bouchemaine')).toBe('Bouchemaine')
  })
})

describe('création de contact (contactForm8)', () => {
  test('téléphone de moins de 8 chiffres : refusé', async () => {
    const err = await creerContactV9(db, BRUNO, { ...saisie, telephone: '06 12' }).catch((e) => e)
    expect(err).toBeInstanceOf(ErreurMetier)
    expect(err.message).toBe('Vérifiez le nom, l’adresse et le téléphone.')
  })
  test('nom ou adresse manquant : refusé', async () => {
    expect((await creerContactV9(db, BRUNO, { ...saisie, nom: ' ' }).catch((e) => e)).message).toBe('Vérifiez le nom, l’adresse et le téléphone.')
    expect((await creerContactV9(db, BRUNO, { ...saisie, adresse: '' }).catch((e) => e)).message).toBe('Vérifiez le nom, l’adresse et le téléphone.')
  })
  test('Bruno choisit le responsable ; ville et origine enregistrées', async () => {
    const c = await creerContactV9(db, BRUNO, { ...saisie, responsableId: 'nicolas' })
    expect(c).toMatchObject({ responsableId: 'nicolas', ville: 'Angers', origine: 'Salon', sansSuite: false })
  })
  test('un commercial crée toujours dans son portefeuille', async () => {
    const c = await creerContactV9(db, ANAIS, { ...saisie, nom: 'Essai2', responsableId: 'nicolas', origine: 'Inconnue' })
    expect(c.responsableId).toBe('anais')
    expect(c.origine).toBe('Site internet')
  })
  test('liste des adresses : seulement les contacts visibles ; responsables pour Bruno seulement', async () => {
    const a = await donneesFormulaireContact(db, ANAIS, DATE_DEMO)
    expect(a.adresses).toContain('12 rue Plantagenêt, 49100 Angers')
    expect(a.adresses).not.toContain('18 rue Bressigny, 49100 Angers')
    expect(a.responsables).toBeNull()
    const b = await donneesFormulaireContact(db, BRUNO, DATE_DEMO)
    expect(b.responsables?.map((u) => u.prenom)).toEqual(['Bruno', 'Anaïs', 'Nicolas'])
  })
})

describe('modification de contact', () => {
  test('contrôle d’accès : Anaïs ne modifie pas un contact de Bruno', async () => {
    const err = await modifierContactV9(db, ANAIS, await id('Pasquier'), saisie, DATE_DEMO).catch((e) => e)
    expect(err).toBeInstanceOf(ErreurMetier)
    expect(err.statut).toBe(404)
  })
  test('Bruno modifie : coordonnées et ville mises à jour, responsable inchangé', async () => {
    const c = await modifierContactV9(db, BRUNO, await id('Simon'), { ...saisie, prenom: 'Léa', nom: 'Simon', adresse: '4 rue Haute, 49240 Avrillé', responsableId: 'anais' }, DATE_DEMO)
    expect(c).toMatchObject({ prenom: 'Léa', nom: 'Simon', ville: 'Avrillé', telephone: '06 12 34 56 78', responsableId: 'bruno' })
  })
  test('téléphone invalide : refusé', async () => {
    const err = await modifierContactV9(db, BRUNO, await id('Simon'), { ...saisie, telephone: 'abc' }, DATE_DEMO).catch((e) => e)
    expect(err.message).toBe('Vérifiez le nom, l’adresse et le téléphone.')
  })
})

describe('fiche d’un contact sans devis (visitDialog)', () => {
  test('phases et action suivante', async () => {
    const p = await ficheVisite(db, BRUNO, await id('Pasquier'), DATE_DEMO)
    expect(p).toMatchObject({ phase: 1, action: 'Faire le relevé · 17/12/2026 à 09:30', visite: { famille: 'Fenêtre PVC', quantite: 4, heure: '09:30', date: '2026-12-17' } })
    expect(p.propriete).toEqual({ titulaire: 'Bruno' })
    expect((await ficheVisite(db, BRUNO, await id('Robin'), DATE_DEMO)).action).toBe('Préparer le devis')
    const neuf = await creerContactV9(db, BRUNO, { ...saisie, nom: 'Neuf' })
    expect((await ficheVisite(db, BRUNO, neuf.id, DATE_DEMO)).action).toBe('Planifier la visite')
  })
  test('contact avec devis : pas de fiche visite ; contact invisible : 404', async () => {
    expect((await ficheVisite(db, BRUNO, await id('Dupont'), DATE_DEMO).catch((e) => e)).statut).toBe(404)
    expect((await ficheVisite(db, NICOLAS, await id('Pasquier'), DATE_DEMO).catch((e) => e)).statut).toBe(404)
  })
  test('remplacement en cours : ownership affiche le remplaçant, le titulaire et la date de retour', async () => {
    const t = await db.transfert.create({ data: { atelierId: 'atelier-michel', deUserId: 'anais', versUserId: 'nicolas', debut: new Date('2026-12-15T00:00:00'), fin: new Date('2026-12-20T23:59:59') } })
    const f = await ficheVisite(db, NICOLAS, await id('Leroy'), DATE_DEMO)
    expect(f.propriete).toEqual({ titulaire: 'Anaïs', remplacant: 'Nicolas', retour: '21/12/2026' })
    expect(f.porteurId).toBe('nicolas')
    expect(f.peutTransferer).toBe(false)
    await db.transfert.delete({ where: { id: t.id } })
  })
})

describe('Pas de devis à faire (dismiss7)', () => {
  test('contrôle d’accès', async () => {
    expect((await classerSansSuite(db, NICOLAS, await id('Richard'), DATE_DEMO).catch((e) => e)).statut).toBe(404)
  })
  test('le contact sort des contacts ouverts', async () => {
    const richard = await id('Richard')
    await classerSansSuite(db, BRUNO, richard, DATE_DEMO)
    expect((await db.contact.findUniqueOrThrow({ where: { id: richard } })).sansSuite).toBe(true)
    expect((await contactsOuverts(db, BRUNO, DATE_DEMO)).map((c) => c.id)).not.toContain(richard)
  })
  test('refusé pour un contact qui a un devis', async () => {
    expect((await classerSansSuite(db, BRUNO, await id('Dupont'), DATE_DEMO).catch((e) => e)).code).toBe('DEVIS')
  })
})
