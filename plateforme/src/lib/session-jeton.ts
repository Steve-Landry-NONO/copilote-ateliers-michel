import { createHmac, timingSafeEqual } from 'node:crypto'

export type Role = 'ADMIN' | 'COMMERCIAL'
/**
 * Session : `v` = version de session de l'utilisateur (révocation), `exp` = expiration (ms epoch).
 * Le rôle porté ici n'est qu'indicatif : `sessionValide` le relit en base à chaque requête.
 */
export interface Session { userId: string; atelierId: string; role: Role; v?: number; exp?: number }

function signer(corps: string, secret: string): string {
  return createHmac('sha256', secret).update(corps).digest('base64url')
}

export function encoderJeton(s: Session, secret: string): string {
  const corps = Buffer.from(JSON.stringify(s)).toString('base64url')
  return `${corps}.${signer(corps, secret)}`
}

export function decoderJeton(jeton: string, secret: string, maintenant: number = Date.now()): Session | null {
  const [corps, sig] = jeton.split('.')
  if (!corps || !sig) return null
  const attendu = Buffer.from(signer(corps, secret))
  const recu = Buffer.from(sig)
  if (attendu.length !== recu.length || !timingSafeEqual(attendu, recu)) return null
  try {
    const s = JSON.parse(Buffer.from(corps, 'base64url').toString()) as Session
    if (!s.userId || !s.atelierId || (s.role !== 'ADMIN' && s.role !== 'COMMERCIAL')) return null
    if (typeof s.exp !== 'number' || s.exp < maintenant || typeof s.v !== 'number') return null
    return s
  } catch {
    return null
  }
}
