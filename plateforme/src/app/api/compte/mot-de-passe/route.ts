import { route } from '@/lib/api'
import { changerMotDePasse } from '@/lib/auth'
import { ouvrirSession } from '@/lib/session'

/** Changement de mot de passe : les autres sessions sont fermées, celle-ci est renouvelée. */
export async function POST(req: Request) {
  const corps = (await req.json().catch(() => ({}))) as { actuel?: string; nouveau?: string }
  return route(async (s, db) => {
    await ouvrirSession(await changerMotDePasse(db, s, corps))
    return { ok: true }
  })
}
