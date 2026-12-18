'use client'
/* `reminders8(ds)` : une carte par relance échue. */
import { useCoque } from '../coque'
import { Box, frDate, Pill, plural8 } from '../ui'
import { useDossier } from './panneau'

export interface CarteRelance {
  devisId: string; contactId: string; client: string; telephone: string; email: string; adresse: string
  echeance: string; nbRelances: number; dernierAppel: string | null
}

export function CartesRelances({ relances }: { relances: CarteRelance[] }) {
  const { actions } = useCoque()
  const nav = useDossier()
  if (!relances.length) return <Box>Aucune relance à effectuer.</Box>
  return <>
    {relances.map((r) => (
      <Box key={r.devisId}>
        <div className="between wrap8">
          <button type="button" className="name8" onClick={() => actions.ouvrirDossier(r.contactId)}>{r.client}</button>
          <Pill c={4}>Échéance · {frDate(new Date(r.echeance))}</Pill>
        </div>
        <p>{plural8(r.nbRelances, 'relance')} · Dernier appel {r.dernierAppel ? frDate(new Date(r.dernierAppel)) : 'non renseigné'}</p>
        <div className="pills">
          <a className="action outline" href={`tel:${r.telephone.replace(/[^+0-9]/g, '')}`}>Appeler {r.telephone}</a>
          <button type="button" className="action" onClick={() => nav.appel({ devisId: r.devisId, contactId: r.contactId, nom: r.client, coordonnees: r })}>Noter un appel</button>
        </div>
      </Box>
    ))}
  </>
}
