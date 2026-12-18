'use client'
/* Enregistre les actions globales de cet écran dans la coque (ouvrirDossier, preparerMessage, ouvrirFournisseur). Monté une fois dans app/(app)/layout.tsx. */
import { useEffect, useRef } from 'react'
import { useCoque } from '../coque'
import { useDossier } from './panneau'

export function ActionsDossier() {
  const { enregistrer } = useCoque()
  const nav = useDossier()
  // Référence vers les fonctions les plus récentes : on n'enregistre qu'une fois des enveloppes stables (pas de boucle de rendu).
  const courant = useRef(nav)
  useEffect(() => { courant.current = nav })
  useEffect(() => {
    enregistrer({
      ouvrirDossier: (contactId) => { void courant.current.detail(contactId) },
      preparerMessage: (devisId) => { void courant.current.message(devisId) },
      ouvrirFournisseur: (id) => { void courant.current.fournisseur(id) },
    })
  }, [enregistrer])
  return null
}
