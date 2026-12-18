export interface Trajet { minutes: number; km: number; lon: number; lat: number }

const DELAI_MS = 8000

async function json(fetchFn: typeof fetch, url: string): Promise<unknown> {
  const res = await fetchFn(url, { signal: AbortSignal.timeout(DELAI_MS), headers: { Accept: 'application/json' } })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}

/** Géocodage Base Adresse Nationale puis itinéraire routier OSRM. Toute erreur → null (saisie manuelle au checkpoint). */
export async function calculerTrajet(adresse: string, depart: { lon: number; lat: number }, fetchFn: typeof fetch = fetch): Promise<Trajet | null> {
  try {
    const geo = (await json(fetchFn, `https://api-adresse.data.gouv.fr/search/?q=${encodeURIComponent(adresse)}&limit=1`)) as
      { features?: { properties: { score: number }; geometry: { coordinates: [number, number] } }[] }
    const f = geo.features?.[0]
    if (!f || f.properties.score < 0.5) return null
    const [lon, lat] = f.geometry.coordinates
    const route = (await json(fetchFn, `https://router.project-osrm.org/route/v1/driving/${depart.lon},${depart.lat};${lon},${lat}?overview=false`)) as
      { routes?: { duration: number; distance: number }[] }
    const r = route.routes?.[0]
    if (!r) return null
    return { minutes: Math.round((r.duration / 60) * 100) / 100, km: Math.round((r.distance / 1000) * 10) / 10, lon, lat }
  } catch {
    return null
  }
}
