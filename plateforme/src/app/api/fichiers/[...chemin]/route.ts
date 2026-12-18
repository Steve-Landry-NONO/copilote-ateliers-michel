import { route } from '@/lib/api'
import { lireFichierReleve } from '@/lib/releve-service'

export async function GET(_: Request, ctx: RouteContext<'/api/fichiers/[...chemin]'>) {
  const { chemin } = await ctx.params
  return route(async (s, db) => {
    const f = await lireFichierReleve(db, s, chemin)
    return new Response(new Uint8Array(f.contenu), { headers: { 'Content-Type': f.mime, 'Cache-Control': 'private, max-age=3600' } })
  })
}
