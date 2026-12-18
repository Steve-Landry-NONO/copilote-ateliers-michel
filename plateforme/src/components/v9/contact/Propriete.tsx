/* `ownership(d)` : responsable actuel, ou remplaçant avec titulaire et date de retour. */
import type { Propriete as P } from '@/lib/contacts'

export function Propriete({ p }: { p: P }) {
  if (!p.remplacant) return <b>{p.titulaire}</b>
  return <><b>{p.remplacant} · remplacement</b><small>Titulaire · {p.titulaire}<br />Retour le {p.retour}</small></>
}
