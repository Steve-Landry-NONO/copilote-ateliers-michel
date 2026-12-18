import { route } from '@/lib/api'
import { ordonnerPreferences } from '@/lib/reglages'

export async function PUT(req: Request) {
  const corps = (await req.json().catch(() => ({}))) as { famille?: string; fournisseurIds?: string[] }
  return route((s, db) => ordonnerPreferences(db, s, corps))
}
