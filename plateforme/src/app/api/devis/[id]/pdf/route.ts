import { route } from '@/lib/api'
import { genererPdfDevis, lirePdfDevis } from '@/lib/devis-service'

/** Génère (ou régénère) le PDF du devis. */
export async function POST(_: Request, ctx: RouteContext<'/api/devis/[id]/pdf'>) {
  const { id } = await ctx.params
  return route(async (s, db) => {
    await genererPdfDevis(db, s, id)
    return { ok: true, url: `/api/devis/${id}/pdf?v=${Date.now()}` }
  })
}

/** Sert le PDF (le génère s'il manque). `?fiche=` : version archivée ; `?telecharger` : en pièce jointe. */
export async function GET(req: Request, ctx: RouteContext<'/api/devis/[id]/pdf'>) {
  const { id } = await ctx.params
  const url = new URL(req.url)
  const telecharger = url.searchParams.has('telecharger')
  const fiche = url.searchParams.get('fiche') ?? undefined
  return route(async (s, db) => {
    const { fichier, contenu } = await lirePdfDevis(db, s, id, fiche)
    return new Response(new Uint8Array(contenu), { headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `${telecharger ? 'attachment' : 'inline'}; filename="${fichier}"`,
      'Cache-Control': 'private, no-store',
    } })
  })
}
