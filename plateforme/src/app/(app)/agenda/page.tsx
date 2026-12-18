import { redirect } from 'next/navigation'
import { BarrePortee, Semaine } from '@/components/v9/agenda/Semaine'
import { Entete, frDate, Pied } from '@/components/v9/ui'
import { agendaV9 } from '@/lib/agenda'
import { prisma } from '@/lib/db'
import { getSession } from '@/lib/session'

/** Page 1 de la maquette : `head('Agenda', …)`, `scopeBar()`, `agenda()`. `?semaine=` décalage en semaines (`week8`), `?responsable=` portefeuille (Bruno). */
export default async function Agenda({ searchParams }: PageProps<'/agenda'>) {
  const s = await getSession()
  if (!s) redirect('/connexion')
  const sp = await searchParams
  const decalage = typeof sp.semaine === 'string' && /^-?\d{1,3}$/.test(sp.semaine) ? Number(sp.semaine) : 0
  const resp = s.role === 'ADMIN' && typeof sp.responsable === 'string' && sp.responsable ? sp.responsable : undefined
  const maintenant = new Date()
  const [a, equipe] = await Promise.all([
    agendaV9(prisma, s, { decalage, responsable: resp }, maintenant),
    s.role === 'ADMIN' ? prisma.utilisateur.findMany({ where: { atelierId: s.atelierId }, orderBy: [{ role: 'asc' }, { prenom: 'asc' }], select: { id: true, prenom: true } }) : null,
  ])
  const moi = equipe?.find((u) => u.id === s.userId)
  return (
    <>
      <Entete titre="Agenda" sousTitre="Sélectionnez une visite pour démarrer ou reprendre le relevé." date={frDate(maintenant)} />
      {equipe && moi && <BarrePortee equipe={equipe} moi={moi} choisi={resp} decalage={decalage} />}
      <Semaine lundi={a.lundi} samedi={a.samedi} jours={a.jours} total={a.total} decalage={decalage} responsable={resp} />
      <Pied date={frDate(maintenant)} />
    </>
  )
}
