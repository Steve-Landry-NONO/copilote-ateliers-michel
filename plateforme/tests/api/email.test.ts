import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import type { PrismaClient } from '@/generated/prisma/client'
import { actionFiche } from '@/lib/fiche-service'
import { envoyerDevis } from '@/lib/devis-service'
import { configEmail, type MessageSortant } from '@/lib/email'
import { preparerBaseTest } from '../helpers/db'
import { releveScenario1 } from '../helpers/scenario'

let db: PrismaClient
const BRUNO = { userId: 'bruno', atelierId: 'atelier-michel', role: 'ADMIN' as const }
const DATE = new Date('2026-12-18T10:00:00')
beforeAll(async () => { db = await preparerBaseTest('email') }, 120000)
afterAll(async () => { await db?.$disconnect() })

async function devisValide() {
  const id = await releveScenario1(db)
  await actionFiche(db, BRUNO, id, { action: 'calculer' }, DATE)
  const f = await actionFiche(db, BRUNO, id, { action: 'valider' }, DATE)
  return db.devis.findUniqueOrThrow({ where: { ficheId: f.id } })
}

const SMTP = { hote: 'smtp.gmail.com', port: 465, utilisateur: 'atelier.demo@gmail.com', motDePasse: 'x', expediteur: 'Ateliers Michel <atelier.demo@gmail.com>' }
function transportEspion() {
  const envoyes: MessageSortant[] = []
  return { envoyes, transport: { envoyer: async (m: MessageSortant) => { envoyes.push(m) } } }
}

describe('configuration SMTP', () => {
  test('incomplète : aucun envoi réel possible', () => {
    expect(configEmail({ SMTP_HOST: 'smtp.gmail.com' })).toBeNull()
  })
  test('complète : port 465 par défaut, redirection lue', () => {
    const c = configEmail({ SMTP_HOST: 'smtp.gmail.com', SMTP_USER: 'a@gmail.com', SMTP_PASS: 'p', MAIL_REDIRECTION: 'moi@gmail.com' })
    expect(c).toMatchObject({ hote: 'smtp.gmail.com', port: 465, utilisateur: 'a@gmail.com', expediteur: 'a@gmail.com', redirection: 'moi@gmail.com' })
  })
})

describe('envoi du devis par e-mail', () => {
  test('sans SMTP : envoi simulé, devis envoyé, rien ne part', async () => {
    const d = await devisValide()
    const { envoyes, transport } = transportEspion()
    const r = await envoyerDevis(db, BRUNO, d.id, { texte: 'Bonjour' }, { config: null, transport }, DATE)
    expect(r.mode).toBe('simule')
    expect(r.devis.statut).toBe('ENVOYE')
    expect(envoyes).toHaveLength(0)
  })

  test('avec SMTP et redirection : part vers la redirection, PDF joint', async () => {
    const d = await devisValide()
    const { envoyes, transport } = transportEspion()
    const r = await envoyerDevis(db, BRUNO, d.id, { objet: 'Votre devis', texte: 'Bonjour Madame' }, { config: { ...SMTP, redirection: 'moi@gmail.com' }, transport }, DATE)
    expect(r).toMatchObject({ mode: 'reel', a: 'moi@gmail.com' })
    expect(envoyes).toHaveLength(1)
    expect(envoyes[0]).toMatchObject({ a: 'moi@gmail.com', objet: 'Votre devis', de: SMTP.expediteur })
    expect(envoyes[0].texte).toContain('Bonjour Madame')
    expect(envoyes[0].pieceJointe.nom).toBe(`${d.numero}-v1.pdf`)
    expect(envoyes[0].pieceJointe.contenu.subarray(0, 4).toString()).toBe('%PDF')
    expect(r.devis.statut).toBe('ENVOYE')
  })

  test('avec SMTP sans redirection : une adresse fictive est refusée et le devis reste prêt', async () => {
    const d = await devisValide()
    const { envoyes, transport } = transportEspion()
    await expect(envoyerDevis(db, BRUNO, d.id, { destinataire: 'client@exemple.fr' }, { config: SMTP, transport }, DATE))
      .rejects.toMatchObject({ code: 'ADRESSE_FICTIVE' })
    expect(envoyes).toHaveLength(0)
    expect((await db.devis.findUniqueOrThrow({ where: { id: d.id } })).statut).toBe('PRET')
  })

  test('destinataire mal formé : refusé', async () => {
    const d = await devisValide()
    await expect(envoyerDevis(db, BRUNO, d.id, { destinataire: 'pas-une-adresse' }, { config: null }, DATE))
      .rejects.toMatchObject({ code: 'EMAIL' })
  })

  test('panne SMTP : erreur claire et devis non marqué envoyé', async () => {
    const d = await devisValide()
    const transport = { envoyer: async () => { throw new Error('535 auth') } }
    await expect(envoyerDevis(db, BRUNO, d.id, {}, { config: { ...SMTP, redirection: 'moi@gmail.com' }, transport }, DATE))
      .rejects.toMatchObject({ code: 'ENVOI' })
    expect((await db.devis.findUniqueOrThrow({ where: { id: d.id } })).statut).toBe('PRET')
  })
})
