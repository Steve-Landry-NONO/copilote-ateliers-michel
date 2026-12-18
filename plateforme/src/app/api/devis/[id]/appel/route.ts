import { route } from '@/lib/api'
import { noterAppel, type ResultatAppel } from '@/lib/relances'

/** `callLog` : Pas joint / Joint / Rappeler le… (date AAAA-MM-JJ) + note. */
export async function POST(req: Request, ctx: RouteContext<'/api/devis/[id]/appel'>) {
  const { id } = await ctx.params
  const corps = (await req.json().catch(() => ({}))) as { resultat?: ResultatAppel; note?: string; rappelLe?: string }
  const rappelLe = typeof corps.rappelLe === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(corps.rappelLe) ? new Date(`${corps.rappelLe}T09:00:00`) : undefined
  return route(async (s, db) => ({ devis: await noterAppel(db, s, id, { resultat: corps.resultat as ResultatAppel, note: corps.note, rappelLe }) }))
}
