import { notFound, redirect } from 'next/navigation'
import { OuvrirDossier } from '@/components/v9/dossier/ouvrir'
import { Entete, frDate, Pied } from '@/components/v9/ui'
import { peutVoirContact } from '@/lib/acces'
import { prisma } from '@/lib/db'
import { getSession } from '@/lib/session'

/** Lien direct vers un dossier : la page ouvre le panneau dossier (`detail`) ; la liste complète reste sur /dossiers. */
export default async function FicheDossier({ params }: PageProps<'/dossiers/[contactId]'>) {
  const s = await getSession()
  if (!s) redirect('/connexion')
  const { contactId } = await params
  if (!(await peutVoirContact(prisma, s, contactId))) notFound()
  const c = await prisma.contact.findUniqueOrThrow({ where: { id: contactId } })
  const maintenant = new Date()
  return (
    <>
      <Entete titre="Dossiers" sousTitre="Du premier contact à la décision du client." date={frDate(maintenant)} />
      <div className="stack"><OuvrirDossier contactId={c.id} nom={`${c.prenom} ${c.nom}`} /></div>
      <Pied date={frDate(maintenant)} />
    </>
  )
}
