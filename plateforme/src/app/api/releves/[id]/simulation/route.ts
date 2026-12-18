import { route } from '@/lib/api'
import { simulerFiche } from '@/lib/fiche-service'

/** Résumé chiffré du relevé : calcul complet de la fiche, sans rien enregistrer. */
export async function GET(_: Request, ctx: RouteContext<'/api/releves/[id]/simulation'>) {
  const { id } = await ctx.params
  return route((s, db) => simulerFiche(db, s, id))
}
