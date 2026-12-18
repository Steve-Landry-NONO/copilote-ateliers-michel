import { route } from '@/lib/api'
import { donneesPlanification, planifierVisiteV9, type SaisieVisite } from '@/lib/agenda'

/** Données de la planification (planner8) : contacts ouverts, familles du catalogue. */
export async function GET() {
  return route(async (s, db) => donneesPlanification(db, s))
}

/** Confirmer le rendez-vous (book8). */
export async function POST(req: Request) {
  const c = (await req.json().catch(() => ({}))) as SaisieVisite
  return route(async (s, db) => ({ visite: await planifierVisiteV9(db, s, c) }))
}
