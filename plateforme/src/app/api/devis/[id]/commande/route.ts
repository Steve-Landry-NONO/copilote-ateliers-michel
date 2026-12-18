import { route } from '@/lib/api'
import { preparerCommande } from '@/lib/devis-service'

/** `finish8` : date et heure de pose d'un devis signé. Aucune commande externe n'est passée. */
export async function POST(req: Request, ctx: RouteContext<'/api/devis/[id]/commande'>) {
  const { id } = await ctx.params
  const corps = (await req.json().catch(() => ({}))) as { date?: string; heure?: string; verifie?: boolean }
  return route(async (s, db) => ({ devis: await preparerCommande(db, s, id, corps) }))
}
