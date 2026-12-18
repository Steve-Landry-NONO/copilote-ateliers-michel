import { notFound, redirect } from 'next/navigation'
import { Releve } from '@/components/v9/releve/Releve'
import { frDate } from '@/components/v9/ui'
import { ErreurMetier } from '@/lib/acces'
import { prisma } from '@/lib/db'
import { etatReleve } from '@/lib/releve-etat'
import { getSession } from '@/lib/session'

const heure = (d: Date) => d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' })
const jour = (d: Date) => d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Europe/Paris' })

export default async function PageReleve({ params }: PageProps<'/releve/[id]'>) {
  const { id } = await params
  const s = await getSession()
  if (!s) redirect('/connexion')
  let etat: Awaited<ReturnType<typeof etatReleve>>
  try {
    etat = await etatReleve(prisma, s, id)
  } catch (e) {
    if (e instanceof ErreurMetier) notFound()
    throw e
  }
  // Sous-titre de la maquette : « JJ/MM/AAAA · HH:MM » de la visite (calculé ici pour éviter un écart d'hydratation).
  const visite = etat.visite ? `${jour(etat.visite.debut)} · ${heure(etat.visite.debut)}` : null
  return <Releve initial={JSON.parse(JSON.stringify(etat))} aujourdhui={frDate(new Date())} sousTitreVisite={visite} />
}
