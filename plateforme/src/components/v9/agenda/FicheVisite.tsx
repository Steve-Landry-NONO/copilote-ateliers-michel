'use client'
/* `visitDialog(j)` : fiche d'un contact sans devis. */
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { nouveauReleve } from '@/app/(app)/releve/actions'
import type { FicheVisite as Fiche } from '@/lib/contacts'
import { appeler, useCoque } from '../coque'
import { Comm } from '../contact/Comm'
import { Propriete } from '../contact/Propriete'
import { Note } from '../ui'

export function FicheVisite({ fiche }: { fiche: Fiche }) {
  const { actions, toast, fermer, rafraichir } = useCoque()
  const router = useRouter()
  const [occupe, setOccupe] = useState(false)
  const [, demarrer] = useTransition()
  const v = fiche

  function ouvrirReleve() {
    if (v.phase === 2 && v.releveId) { router.push(`/releve/${v.releveId}`); return }
    const f = new FormData()
    if (v.visite) f.set('visiteId', v.visite.id)
    else f.set('contactId', v.id)
    demarrer(() => nouveauReleve(f))
  }

  async function agir(action: 'sans-suite' | 'releve-effectue') {
    setOccupe(true)
    try {
      await appeler(`/api/contacts/${v.id}`, { json: { action } })
      rafraichir()
      if (action === 'sans-suite') { fermer(); toast('Visite classée sans devis.') }
      else actions.ouvrirVisite(v.id)
    } catch (x) {
      toast((x as Error).message)
    } finally {
      setOccupe(false)
    }
  }

  return (
    <>
      <Propriete p={v.propriete} />
      <Comm telephone={v.telephone} email={v.email} adresse={v.adresse} />
      <button type="button" className="link" onClick={() => actions.modifierContact(v.id)}>Modifier le contact</button>
      <Note>{v.action}</Note>
      <p>{v.visite?.famille ? `${v.visite.quantite ?? 1} × ${v.visite.famille}` : 'Ouvrage à préciser lors de la planification'}</p>
      {v.phase
        ? <button type="button" className="action" onClick={ouvrirReleve}>Ouvrir le relevé</button>
        : <button type="button" className="action" onClick={() => actions.planifier(v.id)}>Planifier la visite</button>}
      <div className="pills part">
        {v.phase === 1 && <>
          <button type="button" className="action outline" onClick={() => actions.planifier(v.id)}>Déplacer</button>
          <button type="button" className="action outline" disabled={occupe} onClick={() => agir('releve-effectue')}>Relevé effectué</button>
        </>}
        <button type="button" className="action outline" disabled={occupe} onClick={() => agir('sans-suite')}>Pas de devis à faire</button>
        {v.peutTransferer && <button type="button" className="link" onClick={() => actions.transferer(v.id)}>Transférer le contact</button>}
      </div>
    </>
  )
}
