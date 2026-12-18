'use client'
/* Éléments interactifs de `account` : boutons « Transférer des contacts », « Arrêter le remplacement » et date de démonstration (`advance`). */
import { usePathname, useRouter } from 'next/navigation'
import { useState } from 'react'
import { appeler, useCoque } from '../coque'
import { useOuvrirTransfert } from './transfert'

/** `btn('Transférer des contacts', 'transfer(j)', 'action')` */
export function BoutonTransfert({ titulaireId }: { titulaireId: string }) {
  const ouvrir = useOuvrirTransfert()
  return <button type="button" className="action" onClick={() => ouvrir({ titulaireId })}>Transférer des contacts</button>
}

/** `sel('Portefeuille à transférer', 'trans8', team, 0) + act8('Transférer des contacts', …)` (écran Équipe). */
export function ChoixPortefeuille({ equipe }: { equipe: { id: string; prenom: string }[] }) {
  const ouvrir = useOuvrirTransfert()
  const [titulaire, setTitulaire] = useState(equipe[0]?.id ?? '')
  return (
    <>
      <label>Portefeuille à transférer<select id="trans8" value={titulaire} onChange={(e) => setTitulaire(e.target.value)}>
        {equipe.map((u) => <option key={u.id} value={u.id}>{u.prenom}</option>)}
      </select></label>
      <button type="button" className="action" onClick={() => ouvrir({ titulaireId: titulaire })}>Transférer des contacts</button>
    </>
  )
}

/** `stopMove(j)` : fin immédiate du remplacement. */
export function ArreterRemplacement({ id }: { id: string }) {
  const { toast, rafraichir } = useCoque()
  const [occupe, setOccupe] = useState(false)
  async function arreter() {
    setOccupe(true)
    try { await appeler(`/api/transferts/${id}`, { method: 'PATCH' }); toast('Remplacement arrêté'); rafraichir() }
    catch (e) { toast((e as Error).message) }
    finally { setOccupe(false) }
  }
  return <button type="button" className="link" disabled={occupe} onClick={arreter}>Arrêter le remplacement</button>
}

/** `field('Date de démonstration', 'clock', day, 'date', 'min=… onchange="advance(this.value)"')` */
export function DateDemonstration({ valeur, min }: { valeur: string; min: string }) {
  const router = useRouter()
  const chemin = usePathname()
  // `advance(t)` : on n'avance que vers une date postérieure ou égale à aujourd'hui.
  const avancer = (t: string) => { if (t && t >= min) router.push(t === min ? chemin : `${chemin}?date=${t}`) }
  return <label>Date de démonstration<input id="clock" type="date" value={valeur} min={min} onChange={(e) => avancer(e.target.value)} /></label>
}
