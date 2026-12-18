import { route } from '@/lib/api'
import { envoyerDevis } from '@/lib/devis-service'

/** Envoi du devis relu : SMTP si configuré dans .env.local (PDF joint), sinon simulé. Relance planifiée dans les deux cas. */
export async function POST(req: Request, ctx: RouteContext<'/api/devis/[id]/envoyer'>) {
  const { id } = await ctx.params
  const corps = (await req.json().catch(() => ({}))) as { email?: unknown; destinataire?: unknown; objet?: unknown }
  const texte = (v: unknown) => (typeof v === 'string' ? v : undefined)
  return route(async (s, db) => envoyerDevis(db, s, id, { texte: texte(corps.email), destinataire: texte(corps.destinataire), objet: texte(corps.objet) }))
}
