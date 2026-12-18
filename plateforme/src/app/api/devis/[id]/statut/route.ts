import { route } from '@/lib/api'
import { changerStatut } from '@/lib/devis-service'

/** `mark(j, s)` : signé ou refusé (avec motif). */
export async function POST(req: Request, ctx: RouteContext<'/api/devis/[id]/statut'>) {
  const { id } = await ctx.params
  const corps = (await req.json().catch(() => ({}))) as { statut?: string; motif?: string }
  return route(async (s, db) => ({ devis: await changerStatut(db, s, id, { statut: corps.statut, motif: corps.motif }) }))
}
