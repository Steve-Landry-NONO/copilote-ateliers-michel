'use client'
/* Lien direct /dossiers/[contactId] : ouvre le panneau dossier dès l'arrivée sur la page. */
import { useEffect, useRef } from 'react'
import { Box } from '../ui'
import { useDossier } from './panneau'

export function OuvrirDossier({ contactId, nom }: { contactId: string; nom: string }) {
  const nav = useDossier()
  const courant = useRef(nav)
  useEffect(() => { courant.current = nav })
  useEffect(() => {
    // Après les effets de la coque (qui referme la fenêtre à chaque changement de page).
    const t = setTimeout(() => { void courant.current.detail(contactId) }, 0)
    return () => clearTimeout(t)
  }, [contactId])
  return (
    <Box>
      <button type="button" className="name8" onClick={() => nav.detail(contactId)}>{nom}</button>
    </Box>
  )
}
