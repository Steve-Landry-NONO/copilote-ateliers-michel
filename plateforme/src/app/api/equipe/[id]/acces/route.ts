import { route } from '@/lib/api'
import { gererAcces, type ActionAcces } from '@/lib/auth'

/** Administrateur : désactiver, réactiver ou déconnecter partout un membre de l'équipe. */
export async function POST(req: Request, ctx: RouteContext<'/api/equipe/[id]/acces'>) {
  const { id } = await ctx.params
  const corps = (await req.json().catch(() => ({}))) as { action?: ActionAcces }
  return route(async (s, db) => ({ utilisateur: await gererAcces(db, s, id, corps.action as ActionAcces) }))
}
