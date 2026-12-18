import { redirect } from 'next/navigation'
import { BarrePortee, ListeDossiers, lireParametres } from '@/components/v9/liste/dossiers'
import { Entete, frDate, Pied } from '@/components/v9/ui'
import { prisma } from '@/lib/db'
import { listerDossiers } from '@/lib/dossiers'
import { getSession } from '@/lib/session'

/** « Dossiers » : `show(2)` de la maquette, en liste ou en Kanban (`?vue=kanban`). */
export default async function Dossiers({ searchParams }: PageProps<'/dossiers'>) {
  const s = await getSession()
  if (!s) redirect('/connexion')
  const admin = s.role === 'ADMIN'
  const { responsable, filtre, kanban } = lireParametres(await searchParams, admin)
  const maintenant = new Date()
  const [moi, equipe, dossiers] = await Promise.all([
    prisma.utilisateur.findUniqueOrThrow({ where: { id: s.userId } }),
    admin ? prisma.utilisateur.findMany({ where: { atelierId: s.atelierId }, orderBy: { prenom: 'asc' } }) : Promise.resolve([]),
    listerDossiers(prisma, s, { responsable, filtre, aujourdHui: maintenant }),
  ])
  const date = frDate(maintenant)
  return (
    <>
      <Entete titre="Dossiers" sousTitre="Du premier contact à la décision du client." date={date} />
      {admin && <BarrePortee chemin="/dossiers" moi={moi} equipe={equipe} responsable={responsable} filtre={filtre} vue={kanban ? 'kanban' : undefined} />}
      <ListeDossiers page={2} dossiers={dossiers} filtre={filtre} kanban={kanban} responsable={responsable} doublon={!admin || !!responsable} />
      <Pied date={date} />
    </>
  )
}
