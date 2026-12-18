'use client'
/* Enregistre les actions globales de cet écran dans la coque (transferer). Monté une fois dans app/(app)/layout.tsx. */
import { useEffect } from 'react'
import { useCoque } from '../coque'
import { useOuvrirTransfert } from './transfert'

export function ActionsEquipe() {
  const { enregistrer } = useCoque()
  const ouvrirTransfert = useOuvrirTransfert()
  // `transfer(owner, key)` : titulaire = responsable du contact, contact présélectionné.
  useEffect(() => enregistrer({ transferer: (contactId: string) => ouvrirTransfert({ contactId }) }), [enregistrer, ouvrirTransfert])
  return null
}
