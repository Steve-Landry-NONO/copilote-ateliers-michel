import { route } from '@/lib/api'
import { detailDossier } from '@/lib/dossier-detail'

/** Panneau dossier (`detail`) : contrôle d'accès au portefeuille inclus. */
export async function GET(_: Request, ctx: RouteContext<'/api/dossiers/[contactId]'>) {
  const { contactId } = await ctx.params
  return route(async (s, db) => ({ dossier: await detailDossier(db, s, contactId) }))
}
