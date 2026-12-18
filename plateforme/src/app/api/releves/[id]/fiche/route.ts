import { route } from '@/lib/api'
import { actionFiche } from '@/lib/fiche-service'
import { enregistrerReleve } from '@/lib/releve-service'
import { etatReleve } from '@/lib/releve-etat'

export async function POST(req: Request, ctx: RouteContext<'/api/releves/[id]/fiche'>) {
  const { id } = await ctx.params
  const corps = await req.json()
  return route(async (s, db) => {
    await actionFiche(db, s, id, corps)
    if (corps.action === 'valider') await enregistrerReleve(db, s, id, { etape: 6 })
    return etatReleve(db, s, id)
  })
}
