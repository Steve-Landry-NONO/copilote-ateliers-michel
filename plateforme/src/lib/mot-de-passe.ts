import { randomBytes, scrypt as scryptCb, timingSafeEqual, type ScryptOptions } from 'node:crypto'

/* Empreintes scrypt salées : « scrypt$N$sel$empreinte » (base64url). Aucun mot de passe n'est stocké en clair. */

const N = 16384
const LONGUEUR = 64

function scrypt(mdp: string, sel: Buffer, n: number): Promise<Buffer> {
  const options: ScryptOptions = { N: n, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }
  return new Promise((ok, ko) => scryptCb(mdp.normalize('NFKC'), sel, LONGUEUR, options, (e, b) => (e ? ko(e) : ok(b))))
}

export async function hacherMotDePasse(mdp: string): Promise<string> {
  const sel = randomBytes(16)
  const h = await scrypt(mdp, sel, N)
  return `scrypt$${N}$${sel.toString('base64url')}$${h.toString('base64url')}`
}

export async function verifierMotDePasse(mdp: string, empreinte: string | null | undefined): Promise<boolean> {
  const [algo, n, sel, h] = (empreinte ?? '').split('$')
  if (algo !== 'scrypt' || !n || !sel || !h) return false
  const attendu = Buffer.from(h, 'base64url')
  const calcule = await scrypt(mdp, Buffer.from(sel, 'base64url'), Number(n))
  return attendu.length === calcule.length && timingSafeEqual(attendu, calcule)
}

/** Politique minimale : 10 caractères. Renvoie le motif du refus, ou null. */
export function faiblesse(mdp: string): string | null {
  if (mdp.length < 10) return 'Le mot de passe doit contenir au moins 10 caractères.'
  if (mdp.length > 200) return 'Mot de passe trop long.'
  return null
}
