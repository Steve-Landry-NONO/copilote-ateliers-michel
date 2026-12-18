import { route } from '@/lib/api'
import { apercuConfirmation, confirmerPrix } from '@/lib/prix-fournisseurs'

/** `confirmPrice` : lignes en attente et aperçu calculé par le serveur (aucune écriture). */
export async function GET(_: Request, ctx: RouteContext<'/api/devis/[id]/prix'>) {
  const { id } = await ctx.params
  return route(async (s, db) => apercuConfirmation(db, s, id, {}))
}

/** `reprice8` (valider absent) ou `resolvePrice` (valider : true). Prix en centimes HT par demande. */
export async function POST(req: Request, ctx: RouteContext<'/api/devis/[id]/prix'>) {
  const { id } = await ctx.params
  const corps = (await req.json().catch(() => ({}))) as { prix?: Record<string, unknown>; valider?: boolean }
  const prix = corps.prix && typeof corps.prix === 'object' ? corps.prix : {}
  return route(async (s, db) => (corps.valider === true ? confirmerPrix(db, s, id, prix) : apercuConfirmation(db, s, id, prix)))
}
