import { route } from '@/lib/api'
import { actionDemandePrix } from '@/lib/reglages'

export async function PATCH(req: Request, ctx: RouteContext<'/api/demandes-prix/[id]'>) {
  const { id } = await ctx.params
  const corps = (await req.json().catch(() => ({}))) as { action?: string; prixConfirmeCents?: number }
  return route(async (s, db) => ({ demande: await actionDemandePrix(db, s, id, corps) }))
}
