import { route } from '@/lib/api'
import { enregistrerReleve } from '@/lib/releve-service'
import { etatReleve } from '@/lib/releve-etat'

export async function GET(_: Request, ctx: RouteContext<'/api/releves/[id]'>) {
  const { id } = await ctx.params
  return route((s, db) => etatReleve(db, s, id))
}

export async function PATCH(req: Request, ctx: RouteContext<'/api/releves/[id]'>) {
  const { id } = await ctx.params
  const corps = await req.json()
  return route(async (s, db) => { await enregistrerReleve(db, s, id, corps); return etatReleve(db, s, id) })
}
