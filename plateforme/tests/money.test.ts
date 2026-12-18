import { describe, expect, test } from 'vitest'
import { arrondirCents, formatEuros, pctDe } from '@/lib/money'

describe('money', () => {
  test('arrondi au centime half up', () => {
    expect(arrondirCents(41324.2875)).toBe(41324)
    expect(arrondirCents(0.5)).toBe(1)
  })
  test('pourcentage d’un montant en centimes', () => {
    expect(pctDe(149509, 3.5)).toBe(5233)
  })
  test('format euros fr-FR', () => {
    const s = formatEuros(211049).replace(/\s/g, ' ')
    expect(s).toContain('2 110,49')
    expect(s).toContain('€')
  })
})
