'use server'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { ErreurMetier } from '@/lib/acces'
import { authentifier } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { deconnecter, ouvrirSession } from '@/lib/session'

export interface EtatConnexion { erreur?: string; email?: string }

export async function connecter(_: EtatConnexion, formData: FormData): Promise<EtatConnexion> {
  const email = String(formData.get('email') ?? '')
  const motDePasse = String(formData.get('motDePasse') ?? '')
  const h = await headers()
  const ip = h.get('x-forwarded-for')?.split(',')[0]?.trim() || h.get('x-real-ip') || 'local'
  try {
    await ouvrirSession(await authentifier(prisma, { email, motDePasse, ip }))
  } catch (e) {
    if (e instanceof ErreurMetier) return { erreur: e.message, email }
    throw e
  }
  redirect('/')
}

export async function seDeconnecter() {
  await deconnecter()
  redirect('/connexion')
}
