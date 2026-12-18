import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ImportTarif } from '@/components/reglages/ImportTarif'
import { Entete, frDate } from '@/components/v9/ui'
import { prisma } from '@/lib/db'
import { getSession } from '@/lib/session'

export default async function ImportTarifPage() {
  const s = await getSession()
  if (!s) redirect('/connexion')
  if (s.role !== 'ADMIN') redirect('/')
  const fournisseurs = await prisma.fournisseur.findMany({ where: { atelierId: s.atelierId }, orderBy: { nom: 'asc' } })
  return (
    <>
      <Entete titre="Importer un tarif" date={frDate(new Date())}
        sousTitre="Excel ou CSV : les valeurs sont lues directement dans le fichier, l’IA ne fait qu’associer les colonnes. PDF : l’IA lit le document, chaque prix est à vérifier." />
      <p><Link href="/fournisseurs" className="link">← Fournisseurs</Link></p>
      <ImportTarif fournisseurs={fournisseurs.map((f) => ({ id: f.id, nom: f.nom }))} />
    </>
  )
}
