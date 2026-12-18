import { route } from '@/lib/api'
import { releveEffectue } from '@/lib/agenda'
import { classerSansSuite, ficheVisite, lireContact, modifierContactV9, type SaisieContact } from '@/lib/contacts'

/** Coordonnées du contact et, s'il n'a pas de devis, sa fiche visite (visitDialog). */
export async function GET(_req: Request, ctx: RouteContext<'/api/contacts/[id]'>) {
  const { id } = await ctx.params
  return route(async (s, db) => {
    const contact = await lireContact(db, s, id)
    const fiche = await ficheVisite(db, s, id).catch(() => null)
    return { contact, fiche }
  })
}

/** Modification des coordonnées (contactForm8). */
export async function PATCH(req: Request, ctx: RouteContext<'/api/contacts/[id]'>) {
  const { id } = await ctx.params
  const corps = (await req.json().catch(() => ({}))) as SaisieContact
  return route(async (s, db) => ({ contact: await modifierContactV9(db, s, id, corps) }))
}

/** Actions de la fiche visite : « Pas de devis à faire » (dismiss7), « Relevé effectué » (done6). */
export async function POST(req: Request, ctx: RouteContext<'/api/contacts/[id]'>) {
  const { id } = await ctx.params
  const { action } = (await req.json().catch(() => ({}))) as { action?: string }
  return route(async (s, db) => {
    if (action === 'sans-suite') return { contact: await classerSansSuite(db, s, id) }
    if (action === 'releve-effectue') return { releveId: await releveEffectue(db, s, id) }
    return Response.json({ erreur: 'Action inconnue', code: 'ACTION' }, { status: 400 })
  })
}
