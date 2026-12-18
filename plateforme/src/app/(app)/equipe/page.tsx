import { redirect } from 'next/navigation'
import { dateDemonstration, PageCompte } from '@/components/v9/equipe/page-compte'
import { getSession } from '@/lib/session'

/** « Équipe » : `account(9)`, réservé à Bruno. */
export default async function Equipe({ searchParams }: PageProps<'/equipe'>) {
  const s = await getSession()
  if (!s) redirect('/connexion')
  if (s.role !== 'ADMIN') redirect('/')
  const sp = await searchParams
  return <PageCompte s={s} equipe date={dateDemonstration(sp.date)} />
}
