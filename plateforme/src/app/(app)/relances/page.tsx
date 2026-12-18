import { redirect } from 'next/navigation'
import { Perimetre } from '@/components/v9/dossier/perimetre'
import { CartesRelances } from '@/components/v9/dossier/relances'
import { Entete, frDate, Pied } from '@/components/v9/ui'
import { prisma } from '@/lib/db'
import { listerRelances } from '@/lib/relances'
import { getSession } from '@/lib/session'

/** Page 3 de la maquette : `show(3)` + `reminders8`. */
export default async function Relances({ searchParams }: PageProps<'/relances'>) {
  const s = await getSession()
  if (!s) redirect('/connexion')
  const sp = await searchParams
  const resp = s.role === 'ADMIN' && typeof sp.responsable === 'string' ? sp.responsable : null
  const maintenant = new Date()
  const [relances, equipe] = await Promise.all([
    listerRelances(prisma, s, maintenant),
    s.role === 'ADMIN' ? prisma.utilisateur.findMany({ where: { atelierId: s.atelierId }, orderBy: { prenom: 'asc' } }) : Promise.resolve([]),
  ])
  const ids = [...new Set(relances.map((r) => r.contactId))]
  const contacts = await prisma.contact.findMany({ where: { id: { in: ids } }, select: { id: true, email: true, adresse: true } })
  const options = [
    ...equipe.filter((u) => u.id === s.userId).map((u) => ({ id: u.id, libelle: `Mes dossiers · ${u.prenom}` })),
    ...equipe.filter((u) => u.id !== s.userId).map((u) => ({ id: u.id, libelle: u.prenom })),
  ]
  return (
    <>
      <Entete titre="Relances" sousTitre="Rappels du matin · Les appels se font par téléphone." date={frDate(maintenant)} />
      {s.role === 'ADMIN' && <Perimetre options={options} actuel={resp} />}
      <div id="listing" className="stack">
        <CartesRelances relances={relances.filter((r) => !resp || r.responsableId === resp).map((r) => {
          const c = contacts.find((x) => x.id === r.contactId)
          return {
            devisId: r.devisId, contactId: r.contactId, client: r.client, telephone: r.telephone, email: c?.email ?? '', adresse: c?.adresse ?? '',
            echeance: r.echeance.toISOString(), nbRelances: r.nbRelances, dernierAppel: r.dernierAppel?.date.toISOString() ?? null,
          }
        })} />
      </div>
      <Pied date={frDate(maintenant)} />
    </>
  )
}
