import { route } from '@/lib/api'
import { preparerTransfert } from '@/lib/equipe'

/** Données de la fenêtre « Transférer des contacts » : `?titulaire=<userId>` ou `?contact=<contactId>`. */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams
  return route(async (s, db) => preparerTransfert(db, s, { titulaireId: q.get('titulaire') ?? undefined, contactId: q.get('contact') ?? undefined }))
}
