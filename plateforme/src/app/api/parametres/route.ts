import { route } from '@/lib/api'
import { modifierParametres } from '@/lib/reglages'

export async function PUT(req: Request) {
  const corps = await req.json().catch(() => ({}))
  return route(async (s, db) => ({ parametres: await modifierParametres(db, s, corps) }))
}
