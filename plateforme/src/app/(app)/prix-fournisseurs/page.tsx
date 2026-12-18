import { redirect } from 'next/navigation'
import { CartesFournisseurs } from '@/components/v9/dossier/fournisseurs'
import { Perimetre } from '@/components/v9/dossier/perimetre'
import { Entete, frDate, Pied } from '@/components/v9/ui'
import { prisma } from '@/lib/db'
import { suiviPrixFournisseurs } from '@/lib/prix-fournisseurs'
import { getSession } from '@/lib/session'

/** Page 4 de la maquette : `show(4)` + `vendors8`. */
export default async function PrixFournisseurs({ searchParams }: PageProps<'/prix-fournisseurs'>) {
  const s = await getSession()
  if (!s) redirect('/connexion')
  const sp = await searchParams
  const resp = s.role === 'ADMIN' && typeof sp.responsable === 'string' ? sp.responsable : null
  const maintenant = new Date()
  const [fournisseurs, equipe] = await Promise.all([
    suiviPrixFournisseurs(prisma, s, maintenant, resp ?? undefined),
    s.role === 'ADMIN' ? prisma.utilisateur.findMany({ where: { atelierId: s.atelierId }, orderBy: { prenom: 'asc' } }) : Promise.resolve([]),
  ])
  const options = [
    ...equipe.filter((u) => u.id === s.userId).map((u) => ({ id: u.id, libelle: `Mes dossiers · ${u.prenom}` })),
    ...equipe.filter((u) => u.id !== s.userId).map((u) => ({ id: u.id, libelle: u.prenom })),
  ]
  return (
    <>
      <Entete titre="Prix fournisseurs" sousTitre="Les confirmations sont suivies indépendamment des signatures." date={frDate(maintenant)} />
      {s.role === 'ADMIN' && <Perimetre options={options} actuel={resp} />}
      <div id="listing" className="stack"><CartesFournisseurs fournisseurs={fournisseurs} /></div>
      <Pied date={frDate(maintenant)} />
    </>
  )
}
