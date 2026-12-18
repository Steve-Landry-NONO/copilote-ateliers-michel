import { describe, expect, test } from 'vitest'
import { calculerFiche } from '@/lib/calcul/fiche'
import type { LigneEntree } from '@/lib/calcul/types'
import { CONTEXTE_S1, DATE, FOURNISSEURS, GAMMES, LIGNES_S1, PARAMS } from './fixtures'

const base = { gammes: GAMMES, fournisseurs: FOURNISSEURS, params: PARAMS, date: DATE }
const S1 = { ...base, lignes: LIGNES_S1, contexte: CONTEXTE_S1 }
const BOIS: LigneEntree = { gammeRef: 'BOIS-FEN-MELEZE-13', designation: 'Fenêtre bois', quantite: 1, largeurCm: 145, hauteurCm: 110, optionsCents: 0 }
const SAUMUR = { ...CONTEXTE_S1, intervention: 'RENOVATION' as const, etage: 0, sansAscenseur: false, trajet: { minutes: 58, km: 62 } }

describe('règles V9 du moteur de calcul', () => {
  test('accès difficile : majoration d’accès appliquée à la pose même sans étage', () => {
    const sans = calculerFiche({ ...S1, contexte: { ...CONTEXTE_S1, etage: 0, sansAscenseur: false } })
    const avec = calculerFiche({ ...S1, contexte: { ...CONTEXTE_S1, etage: 0, sansAscenseur: false, accesDifficile: true } })
    expect(sans.heures.pose).toBe(7)
    expect(avec.heures.pose).toBe(8.05)
    expect(avec.totalHtCents).toBe(211049)
  })

  test('centre-ville : majoration centre appliquée à la pose', () => {
    const f = calculerFiche({ ...S1, contexte: { ...CONTEXTE_S1, sansAscenseur: false, hyperCentre: true } })
    expect(f.heures.pose).toBe(7.7)
  })

  test('plafond des majorations : majoration plafonnée et point bloquant', () => {
    const f = calculerFiche({ ...S1, params: { ...PARAMS, plafondMajorationPct: 20 }, contexte: { ...CONTEXTE_S1, hyperCentre: true } })
    expect(f.heures.pose).toBe(8.4)
    expect(f.bloquants).toContain('Visite technique requise · majorations hors plafond.')
    expect(calculerFiche({ ...S1, contexte: { ...CONTEXTE_S1, hyperCentre: true } }).bloquants).toEqual([])
  })

  test('frais annexes HT ajoutés au total, hors surcharge énergie', () => {
    const f = calculerFiche({ ...S1, contexte: { ...CONTEXTE_S1, fraisAnnexesCents: 5000 } })
    expect(f.fraisAnnexesCents).toBe(5000)
    expect(f.energieCents).toBe(5233)
    expect(f.totalHtCents).toBe(216049)
  })

  test('location de grue : forfait des paramètres et un véhicule de plus', () => {
    const f = calculerFiche({ ...S1, contexte: { ...CONTEXTE_S1, grue: true } })
    expect(f.grueCents).toBe(140000)
    expect(f.totalHtCents).toBe(351049)
    expect(f.nbVehicules).toBe(3)
  })

  test('véhicules : calcul automatique, matériel lourd, saisie manuelle', () => {
    expect(calculerFiche(S1).nbVehicules).toBe(2)
    expect(calculerFiche({ ...S1, contexte: { ...CONTEXTE_S1, nbPoseurs: 2 } }).nbVehicules).toBe(1)
    expect(calculerFiche({ ...S1, contexte: { ...CONTEXTE_S1, materielLourd: true } }).nbVehicules).toBe(3)
    expect(calculerFiche({ ...S1, contexte: { ...CONTEXTE_S1, materielLourd: true, nbVehicules: 1 } }).nbVehicules).toBe(1)
  })

  test('déplacement : kilomètres comptés par véhicule', () => {
    const f = calculerFiche({ ...base, lignes: [BOIS], contexte: { ...SAUMUR, nbPoseurs: 3 } })
    expect(f.nbVehicules).toBe(2)
    expect(f.deplacementCents).toBe(62 * 2 * 65 * 2 + 3 * 1250)
    expect(f.allersRetours).toBe(1)
  })

  test('effectif ou véhicules invalides : point bloquant', () => {
    const f = calculerFiche({ ...S1, contexte: { ...CONTEXTE_S1, nbVehicules: 0 } })
    expect(f.bloquants).toContain('Vérifier l’effectif et les véhicules.')
  })

  test('heures de pose et de dépose saisies : remplacent les heures calculées', () => {
    const f = calculerFiche({ ...S1, contexte: { ...CONTEXTE_S1, heuresPose: 10, heuresDepose: 2 } })
    expect(f.heures.pose).toBe(11.5)
    expect(f.heures.depose).toBe(2)
    expect(f.heures.total).toBe(13.5)
    expect(f.moCents).toBe(74250)
  })

  test('heures saisies sans ouvrage chiffré : taux horaire de l’atelier', () => {
    const f = calculerFiche({ ...base, lignes: [], contexte: { ...CONTEXTE_S1, sansAscenseur: false, heuresPose: 2, heuresDepose: 0 } })
    expect(f.moCents).toBe(11000)
  })

  test('habillage : cotes plus grandes que le standard, périmètre standard × quantité', () => {
    const f = calculerFiche({ ...S1, lignes: [{ ...LIGNES_S1[0], largeurCm: 130 }] })
    expect(f.lignes[0].habillageCents).toBe(17640)
    expect(f.habillageCents).toBe(17640)
    expect(f.fournituresCents).toBe(f.lignes[0].totalHtCents + 17640)
    expect(calculerFiche(S1).habillageCents).toBe(0)
  })

  test('sur-mesure : prix catalogue majoré, ligne indicative, pas d’habillage', () => {
    const f = calculerFiche({ ...S1, lignes: [{ ...LIGNES_S1[0], largeurCm: 130, surMesure: true }] })
    const g = calculerFiche({ ...S1, lignes: [{ ...LIGNES_S1[0], surMesure: true, optionsCents: 1000 }] })
    expect(g.lignes[0].puHtCents).toBe(47523 + 1000)
    expect(g.lignes[0].indicatif).toBe(true)
    expect(g.indicatif).toBe(true)
    expect(f.lignes[0].habillageCents).toBe(0)
    expect(calculerFiche(S1).indicatif).toBe(false)
  })

  test('sur-mesure : prix indicatif saisi par unité', () => {
    const f = calculerFiche({ ...S1, lignes: [{ ...LIGNES_S1[0], surMesure: true, prixIndicatifCents: 50000, optionsCents: 2000 }] })
    expect(f.lignes[0].puHtCents).toBe(52000)
    expect(f.lignes[0].totalHtCents).toBe(104000)
  })

  test('TVA choisie par ouvrage : remplace l’indication', () => {
    const f = calculerFiche({ ...S1, lignes: LIGNES_S1.map((l) => ({ ...l, tauxTva: 0.2 as const })) })
    expect(f.lignes.map((l) => l.tauxTva)).toEqual([0.2, 0.2])
    expect(f.lignes[0].regleTva).toBe('TVA-NEUF-AGENC-06')
    expect(f.tva).toEqual([{ taux: 0.2, baseCents: 211049, montantCents: 42210 }])
  })

  test('Uw saisi aux options : remplace celui du catalogue pour la TVA', () => {
    const f = calculerFiche({ ...S1, lignes: [{ ...LIGNES_S1[0], uw: 1.5 }] })
    expect(f.lignes[0].uw).toBe(1.5)
    expect(f.lignes[0].tauxTva).toBe(0.1)
  })

  test('grand déplacement : plus de 90 min et plus d’une journée → montant manuel obligatoire', () => {
    const loin = { ...CONTEXTE_S1, nbPoseurs: 1, trajet: { minutes: 100, km: 120 } }
    const f = calculerFiche({ ...S1, contexte: loin })
    expect(f.allersRetours).toBe(2)
    expect(f.grandDeplacement).toBe(true)
    expect(f.bloquants).toContain('Grand déplacement à chiffrer manuellement.')
    expect(f.deplacementCents).toBe(0)
    const g = calculerFiche({ ...S1, contexte: { ...loin, grandDeplacementCents: 60000 } })
    expect(g.deplacementCents).toBe(60000)
    expect(g.bloquants).toEqual([])
    const h = calculerFiche({ ...S1, contexte: { ...loin, nbPoseurs: 3 } })
    expect(h.grandDeplacement).toBe(false)
    expect(h.deplacementCents).toBeGreaterThan(0)
  })

  test('détail du résumé : lignes libellées dont la somme fait le total HT', () => {
    const f = calculerFiche({ ...S1, contexte: { ...CONTEXTE_S1, remiseCommercialePct: 10, fraisAnnexesCents: 5000, grue: true } })
    const libelles = f.detail.map((d) => d.libelle)
    expect(libelles).toEqual(expect.arrayContaining([
      '2 × Fenêtre PVC 2 vantaux', '1 × Porte-fenêtre PVC', 'Pose · 8,05 h', 'Dépose · 1,75 h', 'Trajet · 22 min aller · offert',
      'Restauration', 'Location de grue', 'Frais annexes', 'Surcharge énergie · 3,5 %', 'Remise client 10 %',
    ]))
    expect(f.detail.reduce((s, d) => s + d.montantCents, 0)).toBe(f.totalHtCents)
  })

  test('règles existantes inchangées pour le scénario 1', () => {
    const f = calculerFiche(S1)
    expect(f.totalHtCents).toBe(211049)
    expect(f.bloquants).toEqual([])
    expect(f.nbJours).toBe(1)
  })
})
