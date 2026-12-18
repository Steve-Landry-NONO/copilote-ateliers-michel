import { route } from '@/lib/api'
import { interrompreTransfert } from '@/lib/equipe'

/** `stopMove` : « Arrêter le remplacement » (fin immédiate, l'historique est conservé). */
export async function PATCH(_req: Request, ctx: RouteContext<'/api/transferts/[id]'>) {
  const { id } = await ctx.params
  return route(async (s, db) => ({ transfert: await interrompreTransfert(db, s, id) }))
}
