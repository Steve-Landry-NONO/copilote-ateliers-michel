import { redirect } from 'next/navigation'
import { dateDemonstration, PageCompte } from '@/components/v9/equipe/page-compte'
import { getSession } from '@/lib/session'

/** « Compte et absences » : `account(8)`. Bruno voit les trois portefeuilles, un commercial le sien. */
export default async function Compte({ searchParams }: PageProps<'/compte'>) {
  const s = await getSession()
  if (!s) redirect('/connexion')
  const sp = await searchParams
  return <PageCompte s={s} equipe={false} date={dateDemonstration(sp.date)} />
}
