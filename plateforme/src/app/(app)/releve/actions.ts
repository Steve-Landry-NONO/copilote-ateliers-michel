'use server'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/db'
import { creerReleve } from '@/lib/releve-service'
import { getSession } from '@/lib/session'

/** Crée un relevé (depuis une visite ou un contact si fournis) et ouvre l'écran. */
export async function nouveauReleve(formData: FormData) {
  const s = await getSession()
  if (!s) redirect('/connexion')
  const id = await creerReleve(prisma, s, {
    visiteId: (formData.get('visiteId') as string) || undefined,
    contactId: (formData.get('contactId') as string) || undefined,
  })
  redirect(`/releve/${id}`)
}
