import { describe, expect, test } from 'vitest'
import { calculerTrajet } from '@/lib/trajet'

const DEPART = { lon: -0.7136, lat: 47.6267 }
const ban = (score = 0.9) => ({ features: [{ properties: { score }, geometry: { coordinates: [-0.55, 47.47] } }] })
const faux = (...reponses: (object | number)[]) => {
  const appels: string[] = []
  const f = (async (url: string) => {
    appels.push(String(url))
    const r = reponses.shift()!
    return typeof r === 'number' ? new Response('erreur', { status: r }) : Response.json(r)
  }) as typeof fetch
  return { f, appels }
}

describe('calculerTrajet', () => {
  test('géocodage BAN puis itinéraire OSRM', async () => {
    const { f, appels } = faux(ban(), { routes: [{ duration: 1341, distance: 26100 }] })
    expect(await calculerTrajet('12 rue Plantagenêt, 49100 Angers', DEPART, f)).toEqual({ minutes: 22.35, km: 26.1, lon: -0.55, lat: 47.47 })
    expect(appels[0]).toContain('api-adresse.data.gouv.fr')
    expect(appels[1]).toContain('-0.7136,47.6267;-0.55,47.47')
  })
  test('adresse introuvable → null', async () => {
    const { f } = faux({ features: [] })
    expect(await calculerTrajet('nulle part', DEPART, f)).toBeNull()
  })
  test('adresse peu sûre (score < 0,5) → null', async () => {
    const { f } = faux(ban(0.3))
    expect(await calculerTrajet('rue ?', DEPART, f)).toBeNull()
  })
  test('itinéraire en erreur → null', async () => {
    const { f } = faux(ban(), 500)
    expect(await calculerTrajet('12 rue Plantagenêt, 49100 Angers', DEPART, f)).toBeNull()
  })
})
