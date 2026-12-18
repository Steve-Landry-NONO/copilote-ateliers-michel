import { route } from '@/lib/api'
import { creerTransfert, type EntreeTransfert } from '@/lib/equipe'

/** `scheduleMove` : remplacement temporaire (tout le portefeuille) ou transfert définitif (contacts cochés). */
export async function POST(req: Request) {
  const corps = (await req.json().catch(() => ({}))) as EntreeTransfert
  return route(async (s, db) => ({ transfert: await creerTransfert(db, s, corps) }))
}
