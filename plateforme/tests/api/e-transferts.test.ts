import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import type { PrismaClient } from '@/generated/prisma/client'
import { ErreurMetier, peutVoirContact, responsablesVisibles } from '@/lib/acces'
import { creerTransfert, interrompreTransfert, listerTransferts, preparerTransfert, resumeEquipe } from '@/lib/equipe'
import { DATE_DEMO, preparerBaseTest } from '../helpers/db'

let db: PrismaClient
const BRUNO = { userId: 'bruno', atelierId: 'atelier-michel', role: 'ADMIN' as const }
const ANAIS = { userId: 'anais', atelierId: 'atelier-michel', role: 'COMMERCIAL' as const }
const NICOLAS = { userId: 'nicolas', atelierId: 'atelier-michel', role: 'COMMERCIAL' as const }
const le = (j: number, h = 12) => new Date(`2026-12-${String(j).padStart(2, '0')}T${String(h).padStart(2, '0')}:00:00`)
const contact = (nom: string) => db.contact.findFirstOrThrow({ where: { nom } })
const erreur = (p: Promise<unknown>) => p.then(() => { throw new Error('aurait dû échouer') }, (e) => e as ErreurMetier)
beforeAll(async () => { db = await preparerBaseTest('e-transferts') }, 120000)
afterAll(async () => { await db?.$disconnect() })

describe('préparer la fenêtre « Transférer des contacts »', () => {
  test('depuis un contact : titulaire = responsable du contact, contact présélectionné', async () => {
    const bernard = await contact('Bernard')
    const p = await preparerTransfert(db, BRUNO, { contactId: bernard.id }, DATE_DEMO)
    expect(p.titulaire).toEqual({ id: 'nicolas', prenom: 'Nicolas' })
    expect(p.candidats.map((u) => u.prenom)).toEqual(['Anaïs', 'Bruno'])
    expect(p.contacts.map((c) => c.nom).sort()).toEqual(['Alex Robin', 'Ana Rouxel', 'Jules Colin', 'Lucas Bernard'])
    expect(p.contacts.every((c) => !c.delegue)).toBe(true)
    expect(p.selection).toEqual([bernard.id])
    expect(p.aujourdHui).toBe('2026-12-17')
  })
  test('depuis un titulaire', async () => {
    const p = await preparerTransfert(db, ANAIS, { titulaireId: 'anais' }, DATE_DEMO)
    expect(p.titulaire.prenom).toBe('Anaïs')
    expect(p.candidats.map((u) => u.prenom)).toEqual(['Nicolas', 'Bruno'])
    expect(p.contacts).toHaveLength(5)
    expect(p.selection).toEqual([])
  })
  test('un commercial ne prépare que ses propres transferts', async () => {
    expect((await erreur(preparerTransfert(db, ANAIS, { titulaireId: 'nicolas' }, DATE_DEMO))).statut).toBe(403)
    const bernard = await contact('Bernard')
    expect((await erreur(preparerTransfert(db, ANAIS, { contactId: bernard.id }, DATE_DEMO))).statut).toBe(403)
  })
})

describe('remplacement temporaire (tout le portefeuille)', () => {
  test('enregistré avec ses contacts et son auteur', async () => {
    const t = await creerTransfert(db, BRUNO, { deUserId: 'nicolas', versUserId: 'anais', debut: '2026-12-18', fin: '2026-12-20' }, DATE_DEMO)
    expect(t.definitif).toBe(false)
    expect(t.parUserId).toBe('bruno')
    expect(JSON.parse(t.contactIds!)).toHaveLength(4)
    const bernard = await contact('Bernard')
    expect(await peutVoirContact(db, ANAIS, bernard.id, le(19))).toBe(true)
    expect(await peutVoirContact(db, NICOLAS, bernard.id, le(19))).toBe(false)
    expect(await peutVoirContact(db, NICOLAS, bernard.id, le(21))).toBe(true)
  })
  test('dates : début passé ou fin avant le début', async () => {
    for (const [debut, fin] of [['2026-12-16', '2026-12-20'], ['2026-12-22', '2026-12-21']]) {
      const e = await erreur(creerTransfert(db, BRUNO, { deUserId: 'anais', versUserId: 'nicolas', debut, fin }, DATE_DEMO))
      expect(e.statut).toBe(400)
      expect(e.message).toBe('Vérifiez les dates du remplacement.')
    }
  })
  test('chevauchement avec un remplacement du même titulaire', async () => {
    const e = await erreur(creerTransfert(db, BRUNO, { deUserId: 'nicolas', versUserId: 'bruno', debut: '2026-12-20', fin: '2026-12-24' }, DATE_DEMO))
    expect(e.message).toBe('Un contact est déjà délégué sur cette période.')
  })
  test('la fenêtre signale les contacts déjà délégués', async () => {
    const p = await preparerTransfert(db, BRUNO, { titulaireId: 'nicolas' }, DATE_DEMO)
    expect(p.contacts.every((c) => c.delegue)).toBe(true)
  })
  test('droits : un commercial pour lui-même seulement', async () => {
    expect((await erreur(creerTransfert(db, ANAIS, { deUserId: 'nicolas', versUserId: 'anais', debut: '2026-12-26', fin: '2026-12-27' }, DATE_DEMO))).statut).toBe(403)
  })
})

describe('arrêter le remplacement', () => {
  test('le titulaire ou Bruno l’arrête : fin aujourd’hui, historique conservé', async () => {
    const t = await creerTransfert(db, ANAIS, { deUserId: 'anais', versUserId: 'nicolas', debut: '2026-12-17', fin: '2026-12-31' }, DATE_DEMO)
    const dupont = await contact('Dupont')
    expect(await peutVoirContact(db, NICOLAS, dupont.id, le(17, 6))).toBe(true)
    expect((await erreur(interrompreTransfert(db, NICOLAS, t.id, le(17, 7)))).statut).toBe(403)
    const arrete = await interrompreTransfert(db, ANAIS, t.id, le(17, 7))
    expect(arrete.interrompuLe).toEqual(le(17, 7))
    expect(arrete.interrompuPar).toBe('anais')
    expect(await db.transfert.findUnique({ where: { id: t.id } })).not.toBeNull()
    expect(await peutVoirContact(db, NICOLAS, dupont.id, DATE_DEMO)).toBe(false)
    expect(await peutVoirContact(db, ANAIS, dupont.id, DATE_DEMO)).toBe(true)
    expect((await erreur(interrompreTransfert(db, BRUNO, t.id, DATE_DEMO))).statut).toBe(400) // déjà interrompu
    expect((await erreur(interrompreTransfert(db, BRUNO, 'inconnu', le(17)))).statut).toBe(404)
  })
  test('après interruption, un nouveau remplacement est possible sur la même période', async () => {
    await expect(creerTransfert(db, ANAIS, { deUserId: 'anais', versUserId: 'bruno', debut: '2026-12-28', fin: '2026-12-29' }, DATE_DEMO)).resolves.toBeTruthy()
  })
})

describe('transfert définitif (contacts cochés)', () => {
  test('aucun contact : refusé', async () => {
    const e = await erreur(creerTransfert(db, BRUNO, { deUserId: 'bruno', versUserId: 'anais', definitif: true, contactIds: [] }, DATE_DEMO))
    expect(e.message).toBe('Sélectionnez au moins un contact.')
  })
  test('change le responsable des contacts cochés et de leurs devis, sans toucher à la visibilité du portefeuille', async () => {
    const marchand = await contact('Marchand')
    const t = await creerTransfert(db, BRUNO, { deUserId: 'bruno', versUserId: 'anais', definitif: true, contactIds: [marchand.id] }, DATE_DEMO)
    expect(t.definitif).toBe(true)
    expect(JSON.parse(t.contactIds!)).toEqual([marchand.id])
    expect((await db.contact.findUniqueOrThrow({ where: { id: marchand.id } })).responsableId).toBe('anais')
    expect((await db.devis.findFirstOrThrow({ where: { contactId: marchand.id } })).responsableId).toBe('anais')
    expect(await responsablesVisibles(db, ANAIS, DATE_DEMO)).toEqual(['anais'])
    expect(await peutVoirContact(db, ANAIS, marchand.id, le(18))).toBe(true)
    expect((await erreur(interrompreTransfert(db, BRUNO, t.id, le(18)))).statut).toBe(400)
  })
  test('contact d’un autre titulaire : refusé', async () => {
    const dupont = await contact('Dupont') // à Anaïs
    const e = await erreur(creerTransfert(db, BRUNO, { deUserId: 'bruno', versUserId: 'nicolas', definitif: true, contactIds: [dupont.id] }, DATE_DEMO))
    expect(e.statut).toBe(400)
  })
  test('contact délégué pendant un remplacement en cours : refusé', async () => {
    const bernard = await contact('Bernard') // Nicolas remplacé du 18 au 20
    const e = await erreur(creerTransfert(db, BRUNO, { deUserId: 'nicolas', versUserId: 'anais', definitif: true, contactIds: [bernard.id] }, DATE_DEMO))
    expect(e.message).toBe('Un contact est déjà délégué sur cette période.')
  })
})

describe('historique et équipe', () => {
  test('historique : états, auteur, interruption ; un commercial ne voit que les siens', async () => {
    const h = await listerTransferts(db, BRUNO, DATE_DEMO)
    expect(h).toHaveLength(4)
    expect(h[0].etat).toBe('Définitif')
    const nicolas = h.find((t) => t.de.prenom === 'Nicolas')!
    expect(nicolas).toMatchObject({ etat: 'Prévu', vers: { prenom: 'Anaïs' }, par: 'Bruno', nbContacts: 4, peutArreter: true })
    const interrompu = h.find((t) => t.interrompuPar)!
    expect(interrompu).toMatchObject({ etat: 'Interrompu', interrompuPar: 'Anaïs', peutArreter: false })
    expect((await listerTransferts(db, BRUNO, le(19))).find((t) => t.de.prenom === 'Nicolas')!.etat).toBe('En cours')
    expect((await listerTransferts(db, BRUNO, le(21))).find((t) => t.de.prenom === 'Nicolas')!.etat).toBe('Terminé')
    const n = await listerTransferts(db, NICOLAS, DATE_DEMO)
    expect(n.map((t) => t.de.prenom + '→' + t.vers.prenom).sort()).toEqual(['Anaïs→Nicolas', 'Nicolas→Anaïs'])
    expect(n.find((t) => t.de.prenom === 'Nicolas')!.peutArreter).toBe(true)
    expect(n.find((t) => t.de.prenom === 'Anaïs')!.peutArreter).toBe(false)
  })
  test('équipe : contacts actifs, devis, rendez-vous et accès à la date de démonstration', async () => {
    const avant = await resumeEquipe(db, BRUNO, DATE_DEMO)
    expect(avant.map((p) => [p.prenom, p.role, p.contactsActifs, p.devis])).toEqual([
      ['Bruno', 'Administrateur', 4, 1], ['Anaïs', 'Commerciale', 6, 5], ['Nicolas', 'Commercial', 4, 3],
    ])
    expect(avant.find((p) => p.prenom === 'Anaïs')!.voit).toEqual(['Anaïs'])
    // Le 19, Anaïs remplace Nicolas : elle voit ses contacts, il n'en voit plus.
    const pendant = await resumeEquipe(db, BRUNO, le(19))
    expect(pendant.map((p) => p.contactsActifs)).toEqual([4, 10, 0])
    expect(pendant.find((p) => p.prenom === 'Anaïs')!.voit).toEqual(['Anaïs', 'Nicolas'])
    expect(pendant.find((p) => p.prenom === 'Nicolas')!.voit).toEqual([])
    expect(pendant[0].voit).toBe('tous')
    const seul = await resumeEquipe(db, NICOLAS, DATE_DEMO)
    expect(seul.map((p) => p.prenom)).toEqual(['Nicolas'])
    expect(seul[0].rendezVous).toBe(1)
  })
})
