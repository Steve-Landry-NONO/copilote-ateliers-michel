import 'server-only'
import { ErreurMetier } from './acces'
import { prisma } from './db'
import { getSession } from './session'
import type { Session } from './session-jeton'

/** Enveloppe des routes : session obligatoire, erreurs métier → JSON. */
export async function route(fn: (s: Session, db: typeof prisma) => Promise<unknown>): Promise<Response> {
  const s = await getSession()
  if (!s) return Response.json({ erreur: 'Session expirée', code: 'SESSION' }, { status: 401 })
  try {
    const r = await fn(s, prisma)
    return r instanceof Response ? r : Response.json(r ?? { ok: true })
  } catch (e) {
    if (e instanceof ErreurMetier) return Response.json({ erreur: e.message, code: e.code }, { status: e.statut })
    console.error(e)
    return Response.json({ erreur: 'Erreur inattendue', code: 'INTERNE' }, { status: 500 })
  }
}
