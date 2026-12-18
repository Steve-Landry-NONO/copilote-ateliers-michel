import { redirect } from 'next/navigation'
import { Accueil, Statistiques } from '@/components/v9/accueil/accueil'
import { BarrePortee, ListeDossiers, lireParametres } from '@/components/v9/liste/dossiers'
import { Entete, frDate, Pied } from '@/components/v9/ui'
import { prisma } from '@/lib/db'
import { journee } from '@/lib/dossiers'
import { getSession } from '@/lib/session'

/** « Ma journée » : `show(0)` de la maquette. */
export default async function MaJournee({ searchParams }: PageProps<'/'>) {
  const s = await getSession()
  if (!s) redirect('/connexion')
  const admin = s.role === 'ADMIN'
  const { responsable, filtre } = lireParametres(await searchParams, admin)
  const maintenant = new Date()
  const [moi, equipe, j] = await Promise.all([
    prisma.utilisateur.findUniqueOrThrow({ where: { id: s.userId } }),
    admin ? prisma.utilisateur.findMany({ where: { atelierId: s.atelierId }, orderBy: { prenom: 'asc' } }) : Promise.resolve([]),
    journee(prisma, s, { responsable, filtre, aujourdHui: maintenant }),
  ])
  const date = frDate(maintenant)
  return (
    <>
      <Entete titre={`Bonjour ${moi.prenom}`} sousTitre="Voici vos rendez-vous et les dossiers à traiter aujourd’hui." date={date} />
      {admin && <BarrePortee chemin="/" moi={moi} equipe={equipe} responsable={responsable} filtre={filtre} />}
      <Accueil prochaine={j.prochaine} aTraiter={j.aTraiter} />
      <Statistiques ind={j.indicateurs} responsable={responsable} />
      <ListeDossiers page={0} dossiers={j.dossiers} filtre={filtre} kanban={false} responsable={responsable} doublon={!admin || !!responsable} />
      <Pied date={date} />
    </>
  )
}
