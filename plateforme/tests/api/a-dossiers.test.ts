import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import type { PrismaClient } from '@/generated/prisma/client'
import { briefDuMatin, ETAPES, indicateurs, journee, listerDossiers, rechercher, type Dossier, type FiltreDossiers } from '@/lib/dossiers'
import { DATE_DEMO, preparerBaseTest } from '../helpers/db'

let db: PrismaClient
const BRUNO = { userId: 'bruno', atelierId: 'atelier-michel', role: 'ADMIN' as const }
const ANAIS = { userId: 'anais', atelierId: 'atelier-michel', role: 'COMMERCIAL' as const }
const NICOLAS = { userId: 'nicolas', atelierId: 'atelier-michel', role: 'COMMERCIAL' as const }
beforeAll(async () => { db = await preparerBaseTest('a-dossiers') }, 120000)
afterAll(async () => { await db?.$disconnect() })

const tous = () => listerDossiers(db, BRUNO, { aujourdHui: DATE_DEMO })
const trouver = (l: Dossier[], nom: string) => l.find((d) => d.nom === nom)!

describe('V9 · étapes du pipeline', () => {
  test('les 9 étapes de la maquette, dans l’ordre, avec leurs couleurs', () => {
    expect(ETAPES.map((e) => e.libelle)).toEqual(['Nouveau contact', 'RDV planifié', 'Relevé effectué', 'En préparation', 'Devis envoyé', 'Relancé', 'Signé', 'Refusé', 'Expiré'])
    expect(ETAPES.map((e) => e.couleur)).toEqual([3, 1, 1, 5, 1, 1, 2, 3, 3])
  })

  test('étape de chaque dossier de démo', async () => {
    const l = await tous()
    const etapes = Object.fromEntries(l.map((d) => [d.nom, d.etapeLibelle]))
    expect(etapes).toMatchObject({
      'Léa Simon': 'Nouveau contact', 'Luc Pasquier': 'RDV planifié', 'Marie Leroy': 'RDV planifié', 'Inès Richard': 'RDV planifié',
      'Alex Robin': 'Relevé effectué', 'Marine Dupont': 'Devis envoyé', 'Ana Rouxel': 'Devis envoyé', 'Claire Martin': 'Relancé',
      'Lucas Bernard': 'Signé', 'Jules Colin': 'Refusé', 'Éva Petit': 'Expiré',
    })
    expect(trouver(l, 'Claire Martin').etapeCouleur).toBe(1)
    expect(trouver(l, 'Lucas Bernard').etapeCouleur).toBe(2)
  })

  test('ordre : dossiers avec devis (numéro décroissant) puis contacts sans devis', async () => {
    const l = await tous()
    expect(l[0].numero).toBe('DEV-2612-038')
    const premierSansDevis = l.findIndex((d) => !d.aDevis)
    expect(l.slice(premierSansDevis).every((d) => !d.aDevis)).toBe(true)
  })
})

describe('V9 · prochaine action, prix, responsable', () => {
  test('actionFor de la maquette', async () => {
    const l = await tous()
    expect(trouver(l, 'Marine Dupont').prochaineAction).toBe('Appeler aujourd’hui · Relancer le fournisseur')
    expect(trouver(l, 'Marine Dupont').aRelancer).toBe(true)
    expect(trouver(l, 'Ana Rouxel').prochaineAction).toBe('Appeler le 18/12/2026')
    expect(trouver(l, 'Ana Rouxel').aRelancer).toBe(false)
    expect(trouver(l, 'Claire Martin').prochaineAction).toBe('Appeler aujourd’hui')
    expect(trouver(l, 'Lucas Bernard').prochaineAction).toBe('Confirmer le prix avant commande')
    expect(trouver(l, 'Pierre Gaudin').prochaineAction).toBe('Préparer la commande')
    expect(trouver(l, 'Jules Colin').prochaineAction).toBe('Dossier clôturé')
    expect(trouver(l, 'Éva Petit').prochaineAction).toBe('Revoir avec le client')
    expect(trouver(l, 'Luc Pasquier').prochaineAction).toBe('Faire le relevé · 17/12/2026 à 09:30')
    expect(trouver(l, 'Alex Robin').prochaineAction).toBe('Préparer le devis')
    expect(trouver(l, 'Léa Simon').prochaineAction).toBe('Planifier la visite')
  })

  test('étiquette prix (priceTag) : prix fournisseur attendu depuis N jours', async () => {
    const l = await tous()
    expect(trouver(l, 'Marine Dupont').prix).toEqual({ texte: 'Prix fournisseur attendu · 6 j', c: 0 })
    expect(trouver(l, 'Lucas Bernard').prix).toEqual({ texte: 'Prix fournisseur attendu · 8 j', c: 0 })
    expect(trouver(l, 'Claire Martin').prix).toBeUndefined()
  })

  test('responsable (ownership) sans remplacement', async () => {
    const d = trouver(await tous(), 'Marine Dupont')
    expect(d.responsabilite).toMatchObject({ titulaireId: 'anais', titulaire: 'Anaïs', actuelId: 'anais', remplacement: false })
  })
})

describe('V9 · accès, portée, filtres', () => {
  test('Bruno voit les 14 dossiers, Anaïs 5, Nicolas 4', async () => {
    expect(await tous()).toHaveLength(14)
    const a = await listerDossiers(db, ANAIS, { aujourdHui: DATE_DEMO })
    expect(a).toHaveLength(5)
    expect(a.every((d) => d.responsabilite.titulaireId === 'anais')).toBe(true)
    expect(await listerDossiers(db, NICOLAS, { aujourdHui: DATE_DEMO })).toHaveLength(4)
  })

  test('portée « Responsable actuel » réservée à Bruno', async () => {
    expect(await listerDossiers(db, BRUNO, { responsable: 'nicolas', aujourdHui: DATE_DEMO })).toHaveLength(4)
    expect(await listerDossiers(db, BRUNO, { responsable: 'bruno', aujourdHui: DATE_DEMO })).toHaveLength(5)
    // Un commercial ne peut pas élargir ni changer sa portée.
    expect(await listerDossiers(db, ANAIS, { responsable: 'nicolas', aujourdHui: DATE_DEMO })).toHaveLength(5)
  })

  test('onglets Tous / À relancer / Prix à confirmer / Signés / En cours / Brouillons', async () => {
    const f = async (filtre: FiltreDossiers) =>
      (await listerDossiers(db, BRUNO, { filtre, aujourdHui: DATE_DEMO })).map((d) => d.nom).sort()
    expect(await f('a_relancer')).toEqual(['Claire Martin', 'Marine Dupont', 'Sophie Marchand'])
    expect(await f('prix_a_confirmer')).toEqual(['Lucas Bernard', 'Marine Dupont'])
    expect(await f('signes')).toEqual(['Lucas Bernard', 'Pierre Gaudin', 'Rémi David'])
    expect(await f('en_cours')).toEqual(['Ana Rouxel', 'Claire Martin', 'Marine Dupont', 'Sophie Marchand'])
    expect(await f('brouillons')).toEqual([])
  })

  test('indicateurs : 9 envoyés, 3 signés, montants HT en centimes', async () => {
    const i = await indicateurs(db, BRUNO, { aujourdHui: DATE_DEMO })
    expect(i.envoyes).toBe(9)
    expect(i.signes).toBe(3)
    const l = await tous()
    const ht = (n: string) => trouver(l, n).totalHtCents!
    expect(i.signeHtCents).toBe(ht('Lucas Bernard') + ht('Pierre Gaudin') + ht('Rémi David'))
    expect(i.attenteHtCents).toBe(ht('Marine Dupont') + ht('Ana Rouxel') + ht('Claire Martin') + ht('Sophie Marchand'))
    expect((await indicateurs(db, ANAIS, { aujourdHui: DATE_DEMO })).envoyes).toBe(4)
  })
})

describe('V9 · Ma journée', () => {
  test('prochaine visite du jour, à traiter ce matin', async () => {
    const j = await journee(db, BRUNO, { aujourdHui: DATE_DEMO })
    expect(j.prochaine?.dossier.nom).toBe('Luc Pasquier')
    expect(j.prochaine?.heure).toBe('09:30')
    expect(j.prochaine?.visite).toMatchObject({ famille: 'Fenêtre PVC', quantite: 4 })
    expect(j.aTraiter.premier).toMatchObject({ titre: 'Commande bloquée', detail: 'Lucas Bernard · signé, prix en attente', chaud: true })
    expect(j.aTraiter.appels).toBe(3)
    expect(j.aTraiter.prix).toBe(2)
    expect(j.dossiers).toHaveLength(14)
  })

  test('Anaïs : sa prochaine visite (Marie Leroy) et ses chiffres', async () => {
    const j = await journee(db, ANAIS, { aujourdHui: DATE_DEMO })
    expect(j.prochaine?.dossier.nom).toBe('Marie Leroy')
    expect(j.aTraiter.premier).toMatchObject({ titre: 'Prochaine visite', detail: 'Marie Leroy · Avrillé', chaud: false })
    expect(j.aTraiter.appels).toBe(2)
    expect(j.aTraiter.prix).toBe(1)
  })
})

describe('V9 · recherche Ctrl K', () => {
  test('q vide : tous les dossiers visibles', async () => {
    expect(await rechercher(db, BRUNO, '', DATE_DEMO)).toHaveLength(14)
    expect(await rechercher(db, ANAIS, '', DATE_DEMO)).toHaveLength(5)
  })
  test('par nom, ville, numéro ; contacts sans devis', async () => {
    const r = await rechercher(db, BRUNO, 'dupont', DATE_DEMO)
    expect(r).toHaveLength(1)
    expect(r[0]).toMatchObject({ type: 'devis', libelle: 'Marine Dupont', detail: 'DEV-2612-038 · Angers' })
    expect(r[0].contactId).toBeTruthy()
    expect((await rechercher(db, BRUNO, '2612-037', DATE_DEMO))[0].libelle).toBe('Lucas Bernard')
    expect(await rechercher(db, BRUNO, 'simon', DATE_DEMO)).toEqual([expect.objectContaining({ type: 'client', libelle: 'Léa Simon', detail: 'Bruno · Nouveau contact' })])
    expect((await rechercher(db, BRUNO, 'avrille', DATE_DEMO)).map((x) => x.libelle).sort()).toEqual(['Marie Leroy', 'Pierre Gaudin', 'Rémi David'])
  })
  test('limitée au portefeuille', async () => {
    expect(await rechercher(db, ANAIS, 'bernard', DATE_DEMO)).toHaveLength(0)
  })
})

describe('V9 · brief du matin', () => {
  test('sections et pastilles', async () => {
    const b = await briefDuMatin(db, BRUNO, DATE_DEMO)
    expect(b.map((s) => s.titre)).toEqual(['Visites sans devis envoyé', 'Signature reçue · commande bloquée', 'Clients à appeler', 'Confirmations fournisseur en attente'])
    const [visites, bloquees, appels, prix] = b
    expect(visites.sousTitre).toBe('Visites des 7 derniers jours')
    expect(visites.vide).toBe('Rien d’autre aujourd’hui.')
    expect(visites.elements.find((e) => e.nom === 'Alex Robin')).toMatchObject({ detail: 'Préparer le devis', pastille: { texte: 'Depuis 1 j', c: 3 } })
    expect(visites.elements.find((e) => e.nom === 'Luc Pasquier')).toMatchObject({ detail: 'Faire le relevé · 17/12/2026 à 09:30', pastille: { texte: 'Aujourd’hui', c: 3 } })
    expect(visites.elements.map((e) => e.nom)).not.toContain('Léa Simon')
    expect(bloquees.elements.map((e) => e.nom)).toEqual(['Lucas Bernard'])
    expect(bloquees.elements[0].detail).toBe('DEV-2612-037 · Saumur')
    expect(appels.elements.map((e) => e.nom).sort()).toEqual(['Claire Martin', 'Marine Dupont', 'Sophie Marchand'])
    expect(prix.elements.map((e) => e.nom).sort()).toEqual(['Lucas Bernard', 'Marine Dupont'])
  })
  test('commercial : seulement son portefeuille', async () => {
    const b = await briefDuMatin(db, ANAIS, DATE_DEMO)
    expect(b.map((s) => s.titre)).toEqual(['Visites sans devis envoyé', 'Clients à appeler', 'Confirmations fournisseur en attente'])
    expect(b[0].elements.map((e) => e.nom)).toEqual(['Marie Leroy'])
  })
})
