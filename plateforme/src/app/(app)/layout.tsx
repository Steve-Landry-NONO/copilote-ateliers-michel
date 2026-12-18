import { redirect } from 'next/navigation'
import { ActionsAgenda } from '@/components/v9/agenda/actions'
import { CoqueV9 } from '@/components/v9/coque'
import { ActionsDossier } from '@/components/v9/dossier/actions'
import { ActionsEquipe } from '@/components/v9/equipe/actions'
import { trouverCompte } from '@/lib/comptes'
import { prisma } from '@/lib/db'
import { listerDemandesPrix } from '@/lib/reglages'
import { listerRelances } from '@/lib/relances'
import { getSession } from '@/lib/session'
import { seDeconnecter } from '../(auth)/connexion/actions'
import { nouveauReleve } from './releve/actions'

export default async function AppLayout({ children }: LayoutProps<'/'>) {
  const session = await getSession()
  if (!session) redirect('/connexion')
  const compte = await trouverCompte(session.userId)
  if (!compte) redirect('/connexion')
  const [relances, demandes] = await Promise.all([listerRelances(prisma, session), listerDemandesPrix(prisma, session)])
  const prix = demandes.reduce((n, g) => n + g.demandes.filter((d) => d.statut === 'ATTENTE').length, 0)
  return (
    <CoqueV9 utilisateur={{ id: compte.id, prenom: compte.prenom, admin: session.role === 'ADMIN' }}
      badges={{ relances: relances.length, prix }} deconnexion={seDeconnecter} nouveauReleve={nouveauReleve}>
      <ActionsDossier /><ActionsAgenda /><ActionsEquipe />
      {children}
    </CoqueV9>
  )
}
