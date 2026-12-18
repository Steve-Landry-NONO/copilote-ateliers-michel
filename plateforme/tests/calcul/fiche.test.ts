import { describe, expect, test } from 'vitest'
import { calculerFiche } from '@/lib/calcul/fiche'
import { CONTEXTE_S1, DATE, FOURNISSEURS, GAMMES, LIGNES_S1, PARAMS } from './fixtures'

const base = { gammes: GAMMES, fournisseurs: FOURNISSEURS, params: PARAMS, date: DATE }
const codes = (f: ReturnType<typeof calculerFiche>) => f.alertes.map((a) => a.code)

describe('calculerFiche', () => {
  test('scénario 1 sans remise fournisseur retrouve les fournitures CMO', () => {
    const sansAccord = new Map(FOURNISSEURS)
    sansAccord.set('deceuninck', { ...FOURNISSEURS.get('deceuninck')!, accordActif: false })
    const f = calculerFiche({ ...base, fournisseurs: sansAccord, lignes: LIGNES_S1, contexte: CONTEXTE_S1 })
    expect(f.lignes.reduce((s, l) => s + l.totalHtCents, 0)).toBe(157378)
  })

  test('scénario 1 corrigé', () => {
    const f = calculerFiche({ ...base, lignes: LIGNES_S1, contexte: CONTEXTE_S1 })
    expect(f.lignes.map((l) => l.puHtCents)).toEqual([41324, 66861])
    expect(f.lignes.reduce((s, l) => s + l.totalHtCents, 0)).toBe(149509)
    expect(f.heures).toEqual({ base: 7, pose: 8.05, depose: 1.75, total: 9.8 })
    expect(f.moCents).toBe(53900)
    expect(f.nbJours).toBe(1)
    expect(f.deplacementCents).toBe(0)
    expect(f.repasCents).toBe(2407)
    expect(f.energieCents).toBe(5233)
    expect(f.totalHtCents).toBe(211049)
    expect(f.tva).toEqual([{ taux: 0.055, baseCents: 211049, montantCents: 11608 }])
    expect(f.totalTtcCents).toBe(222657)
    expect(f.acompteCents).toBe(66797)
    expect(f.alertes).toContainEqual(expect.objectContaining({ code: 'COTES_HORS_STANDARD', ligne: 1 }))
    expect(codes(f)).not.toContain('HORS_ACCORD')
  })

  test('scénario 2 Saumur : trajet facturé et fournisseur hors accord', () => {
    const f = calculerFiche({ ...base,
      lignes: [{ gammeRef: 'BOIS-FEN-MELEZE-13', designation: 'Fenêtre bois', quantite: 1, largeurCm: 145, hauteurCm: 110, optionsCents: 0 }],
      contexte: { ...CONTEXTE_S1, intervention: 'RENOVATION', etage: 0, sansAscenseur: false, nbPoseurs: 2, trajet: { minutes: 58, km: 62 } } })
    expect(f.deplacementCents).toBe(10560)
    expect(codes(f)).toContain('HORS_ACCORD')
    expect(f.heures.depose).toBe(0)
  })

  test('trajet non calculé : alerte et saisie manuelle', () => {
    const f = calculerFiche({ ...base, lignes: LIGNES_S1, contexte: { ...CONTEXTE_S1, trajet: null } })
    expect(codes(f)).toContain('TRAJET_NON_CALCULE')
    expect(f.deplacementCents).toBe(0)
    const g = calculerFiche({ ...base, lignes: LIGNES_S1, contexte: { ...CONTEXTE_S1, trajet: null, deplacementSaisiCents: 5000 } })
    expect(g.deplacementCents).toBe(5000)
  })

  test('déplacement saisi au point de contrôle : prime sur le trajet', () => {
    const f = calculerFiche({ ...base, lignes: LIGNES_S1, contexte: { ...CONTEXTE_S1, deplacementSaisiCents: 7500 } })
    expect(f.deplacementCents).toBe(7500)
  })

  test('ligne sans cote : alerte et exclue des totaux', () => {
    const f = calculerFiche({ ...base, lignes: [...LIGNES_S1, { gammeRef: 'PVC-FEN-CONF-04', designation: 'Fenêtre ?', quantite: 1, largeurCm: null, hauteurCm: 120, optionsCents: 0 }], contexte: CONTEXTE_S1 })
    expect(f.alertes).toContainEqual(expect.objectContaining({ code: 'COTE_MANQUANTE', ligne: 2 }))
    expect(f.lignes).toHaveLength(2)
    expect(f.totalHtCents).toBe(211049)
  })

  test('référence absente : alerte et exclue', () => {
    const f = calculerFiche({ ...base, lignes: [{ gammeRef: null, designation: 'Velux', quantite: 1, largeurCm: 78, hauteurCm: 98, optionsCents: 0 }], contexte: CONTEXTE_S1 })
    expect(codes(f)).toContain('REFERENCE_ABSENTE')
    expect(f.lignes).toHaveLength(0)
  })

  test('heures corrigées par le commercial', () => {
    const f = calculerFiche({ ...base, lignes: LIGNES_S1, contexte: { ...CONTEXTE_S1, heuresCorrigees: 12 } })
    expect(f.moCents).toBe(66000)
    expect(f.heures.total).toBe(12)
  })

  test('contexte incomplet : alertes', () => {
    const f = calculerFiche({ ...base, lignes: LIGNES_S1, contexte: { ...CONTEXTE_S1, intervention: null, nbPoseurs: null, logementPlus2Ans: null } })
    expect(codes(f)).toEqual(expect.arrayContaining(['DEPOSE_NON_PRECISEE', 'POSEURS_NON_PRECISES', 'AGE_LOGEMENT_NON_PRECISE']))
  })

  test('remise commerciale sur le total HT', () => {
    const f = calculerFiche({ ...base, lignes: LIGNES_S1, contexte: { ...CONTEXTE_S1, remiseCommercialePct: 10 } })
    expect(f.remiseCents).toBe(21105)
    expect(f.totalHtCents).toBe(189944)
  })

  test('devis mixte : TVA par taux avec répartition des postes annexes', () => {
    const f = calculerFiche({ ...base,
      lignes: [LIGNES_S1[0], { gammeRef: 'AGENC-DRESSING-10', designation: 'Dressing', quantite: 1, largeurCm: 250, hauteurCm: 200, optionsCents: 0 }],
      contexte: CONTEXTE_S1 })
    expect(f.tva.map((t) => t.taux)).toEqual([0.055, 0.2])
    expect(f.tva.reduce((s, t) => s + t.baseCents, 0)).toBe(f.totalHtCents)
    expect(f.totalTtcCents).toBe(f.totalHtCents + f.totalTvaCents)
  })
})
