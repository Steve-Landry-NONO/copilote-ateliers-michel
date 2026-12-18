import { describe, expect, test } from 'vitest'
import { tvaPourLigne } from '@/lib/calcul/tva'

import type { Intervention } from '@/lib/calcul/types'
const reno: { logementPlus2Ans: boolean; intervention: Intervention } = { logementPlus2Ans: true, intervention: 'RENOVATION' }
const t = (g: Parameters<typeof tvaPourLigne>[0], c = reno) => tvaPourLigne(g, c)

describe('tvaPourLigne', () => {
  test('agencement → 20 %', () => expect(t({ categorie: 'AGENCEMENT', uw: null, sw: null, deltaR: null })).toEqual({ taux: 0.2, code: 'TVA-NEUF-AGENC-06' }))
  test('fenêtre performante → 5,5 %', () => expect(t({ categorie: 'FENETRE', uw: 1.15, sw: 0.4, deltaR: null })).toEqual({ taux: 0.055, code: 'RGE-FEN-01' }))
  test('fenêtre Sw insuffisant → 10 %', () => expect(t({ categorie: 'FENETRE', uw: 1.3, sw: 0.29, deltaR: null }).taux).toBe(0.1))
  test('volet ΔR 0,22 → 10 %', () => expect(t({ categorie: 'VOLET', uw: null, sw: null, deltaR: 0.22 }).taux).toBe(0.1))
  test('volet ΔR 0,25 → 5,5 %', () => expect(t({ categorie: 'VOLET', uw: null, sw: null, deltaR: 0.25 })).toEqual({ taux: 0.055, code: 'RGE-VOLET-04' }))
  test('porte d’entrée Ud 1,10 → 5,5 %', () => expect(t({ categorie: 'PORTE_ENTREE', uw: 1.1, sw: null, deltaR: null })).toEqual({ taux: 0.055, code: 'RGE-PORTE-03' }))
  test('baie Uw 1,40 → 5,5 %', () => expect(t({ categorie: 'BAIE', uw: 1.4, sw: 0.45, deltaR: null })).toEqual({ taux: 0.055, code: 'RGE-BAIE-02' }))
  test('logement de moins de 2 ans → 20 %', () => expect(t({ categorie: 'FENETRE', uw: 1.15, sw: 0.4, deltaR: null }, { logementPlus2Ans: false, intervention: 'RENOVATION' }).taux).toBe(0.2))
  test('neuf → 20 %', () => expect(t({ categorie: 'FENETRE', uw: 1.15, sw: 0.4, deltaR: null }, { logementPlus2Ans: true, intervention: 'NEUF' }).taux).toBe(0.2))
})
