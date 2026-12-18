import { route } from '@/lib/api'
import { messageEnvoi, preparerEmail } from '@/lib/devis-service'

/** `mail(j)` : destinataire, objet, brouillon (existant ou rédigé) et nom du PDF. Rien n'est envoyé. */
export async function GET(_: Request, ctx: RouteContext<'/api/devis/[id]/email'>) {
  const { id } = await ctx.params
  return route(async (s, db) => ({ message: await messageEnvoi(db, s, id) }))
}

/** Brouillon d'e-mail d'accompagnement (IA, avec modèle fixe en repli). Rien n'est envoyé. */
export async function POST(_: Request, ctx: RouteContext<'/api/devis/[id]/email'>) {
  const { id } = await ctx.params
  return route(async (s, db) => ({ texte: await preparerEmail(db, s, id) }))
}
