import type { PrismaClient } from '@/generated/prisma/client'
import { ErreurMetier } from './acces'
import { faiblesse, hacherMotDePasse, verifierMotDePasse } from './mot-de-passe'
import type { Role, Session } from './session-jeton'

/* Authentification : e-mail + mot de passe, limitation des essais, sessions révocables. */

const ESSAIS_MAX = 5
const BLOCAGE_MS = 15 * 60000
/** Empreinte factice : on vérifie toujours un mot de passe, pour ne pas révéler par le temps de réponse qu'un e-mail existe. */
let empreinteLeurre: Promise<string> | null = null

interface Compteur { echecs: number; jusqua: number }
const limiteur = new Map<string, Compteur>()
export function viderLimiteur(): void { limiteur.clear() }

/** Deux compteurs : par compte (une IP changeante ne contourne rien) et par compte + IP. */
function cles(email: string, ip: string) { return [`@${email}`, `${email}|${ip}`] }

function purger(t: number) {
  if (limiteur.size < 5000) return
  for (const [k, c] of limiteur) if (c.jusqua <= t) limiteur.delete(k)
}

export async function authentifier(
  db: PrismaClient, e: { email: string; motDePasse: string; ip: string }, maintenant: Date = new Date(),
): Promise<Session> {
  const email = e.email.trim().toLowerCase()
  const t = maintenant.getTime()
  const ks = cles(email, e.ip)
  purger(t)
  for (const k of ks) { const c = limiteur.get(k); if (c && c.jusqua <= t) limiteur.delete(k) }
  if (ks.some((k) => (limiteur.get(k)?.echecs ?? 0) >= ESSAIS_MAX)) {
    throw new ErreurMetier('BLOQUE', 'Trop de tentatives. Réessayez dans quelques minutes.', 429)
  }
  // L'essai est réservé avant toute attente : des requêtes parallèles ne passent pas toutes le contrôle.
  for (const k of ks) limiteur.set(k, { echecs: (limiteur.get(k)?.echecs ?? 0) + 1, jusqua: t + BLOCAGE_MS })

  const u = email ? await db.utilisateur.findFirst({ where: { email } }) : null
  empreinteLeurre ??= hacherMotDePasse('leurre-jamais-utilise')
  const ok = await verifierMotDePasse(e.motDePasse, u?.motDePasseHash ?? await empreinteLeurre)
  if (!u || !u.actif || !u.motDePasseHash || !ok) {
    throw new ErreurMetier('IDENTIFIANTS', 'E-mail ou mot de passe incorrect.', 401)
  }
  for (const k of ks) limiteur.delete(k)
  await db.utilisateur.update({ where: { id: u.id }, data: { derniereConnexion: maintenant } })
  return { userId: u.id, atelierId: u.atelierId, role: u.role as Role, v: u.versionSession }
}

/** Session relue en base : utilisateur actif, version à jour ; le rôle courant remplace celui du jeton. */
export async function sessionValide(db: PrismaClient, s: Session): Promise<Session | null> {
  const u = await db.utilisateur.findUnique({ where: { id: s.userId } })
  if (!u || !u.actif || u.atelierId !== s.atelierId || (s.v ?? 0) !== u.versionSession) return null
  return { ...s, role: u.role as Role }
}

export async function definirMotDePasse(db: PrismaClient, userId: string, mdp: string): Promise<void> {
  await db.utilisateur.update({ where: { id: userId }, data: { motDePasseHash: await hacherMotDePasse(mdp) } })
}

/** Changement par l'utilisateur : ancien mot de passe exigé ; toutes les autres sessions sont révoquées. */
export async function changerMotDePasse(db: PrismaClient, s: Session, e: { actuel?: string; nouveau?: string }): Promise<Session> {
  const u = await db.utilisateur.findUniqueOrThrow({ where: { id: s.userId } })
  if (!(await verifierMotDePasse(e.actuel ?? '', u.motDePasseHash))) throw new ErreurMetier('MOT_DE_PASSE_ACTUEL', 'Mot de passe actuel incorrect.')
  const f = faiblesse(e.nouveau ?? '')
  if (f) throw new ErreurMetier('MOT_DE_PASSE_FAIBLE', f)
  const maj = await db.utilisateur.update({
    where: { id: u.id }, data: { motDePasseHash: await hacherMotDePasse(e.nouveau!), versionSession: { increment: 1 } },
  })
  return { userId: u.id, atelierId: u.atelierId, role: u.role as Role, v: maj.versionSession }
}

export type ActionAcces = 'desactiver' | 'reactiver' | 'deconnecter'

/** Administrateur : couper ou rouvrir l'accès d'une personne, ou fermer toutes ses sessions. */
export async function gererAcces(db: PrismaClient, s: Session, userId: string, action: ActionAcces) {
  if (s.role !== 'ADMIN') throw new ErreurMetier('ADMIN_SEULEMENT', 'Réservé à l’administrateur', 403)
  const u = await db.utilisateur.findFirst({ where: { id: userId, atelierId: s.atelierId } })
  if (!u) throw new ErreurMetier('INTROUVABLE', 'Utilisateur introuvable', 404)
  if (action === 'desactiver' && u.id === s.userId) throw new ErreurMetier('SOI_MEME', 'Vous ne pouvez pas désactiver votre propre accès.')
  if (!['desactiver', 'reactiver', 'deconnecter'].includes(action)) throw new ErreurMetier('ACTION', 'Action inconnue')
  return db.utilisateur.update({
    where: { id: u.id },
    data: action === 'reactiver' ? { actif: true } : { versionSession: { increment: 1 }, ...(action === 'desactiver' ? { actif: false } : {}) },
    select: { id: true, actif: true },
  })
}
