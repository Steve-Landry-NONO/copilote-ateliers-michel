import { route } from '@/lib/api'
import { ficheFournisseur } from '@/lib/prix-fournisseurs'

/** Fiche fournisseur (`supplier8`). */
export async function GET(_: Request, ctx: RouteContext<'/api/fournisseurs/[id]'>) {
  const { id } = await ctx.params
  return route(async (s, db) => ({ fournisseur: await ficheFournisseur(db, s, id) }))
}
