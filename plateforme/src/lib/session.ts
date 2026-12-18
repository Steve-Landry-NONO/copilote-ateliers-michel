import 'server-only'
import { cookies } from 'next/headers'
import { cache } from 'react'
import { sessionValide } from './auth'
import { prisma } from './db'
import { decoderJeton, encoderJeton, type Session } from './session-jeton'

const COOKIE = 'am_session'
const DUREE_MS = 12 * 3600000

function secret(): string {
  const s = process.env.SESSION_SECRET
  if (!s) throw new Error('SESSION_SECRET manquant dans .env.local')
  return s
}

/** Session du cookie, revalidée en base (une fois par requête) : compte actif, version à jour, rôle courant. */
export const getSession = cache(async (): Promise<Session | null> => {
  const c = (await cookies()).get(COOKIE)
  const s = c ? decoderJeton(c.value, secret()) : null
  return s ? sessionValide(prisma, s) : null
})

/** À appeler depuis une Server Function ou une Route Handler. */
export async function ouvrirSession(s: Session): Promise<void> {
  ;(await cookies()).set(COOKIE, encoderJeton({ ...s, exp: Date.now() + DUREE_MS }, secret()), {
    httpOnly: true, sameSite: 'lax', path: '/', maxAge: DUREE_MS / 1000, secure: process.env.NODE_ENV === 'production',
  })
}

export async function deconnecter(): Promise<void> {
  ;(await cookies()).delete(COOKIE)
}
