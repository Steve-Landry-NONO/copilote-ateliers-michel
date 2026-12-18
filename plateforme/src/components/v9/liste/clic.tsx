'use client'
/* Petits boutons cliquables des écrans « Ma journée » et « Dossiers » : le balisage reste rendu par le serveur (children). */
import { useRouter } from 'next/navigation'
import { useTransition, type ReactNode } from 'react'
import { nouveauReleve } from '@/app/(app)/releve/actions'
import { useCoque } from '../coque'

type Cible =
  | { href: string }
  /** `detail(j)` si le contact a un devis, sinon `visitDialog(j)`. */
  | { dossier: { contactId: string; aDevis: boolean } }
  /** `brief()` */
  | { brief: true }
  /** `newLead()` */
  | { contact: true }
  /** `start(j)` : crée le relevé (depuis la visite si fournie) et l'ouvre. */
  | { releve: { visiteId?: string } }

export function Clic({ className, children, ...cible }: Cible & { className: string; children: ReactNode }) {
  const router = useRouter()
  const { actions, brief } = useCoque()
  const [enCours, demarrer] = useTransition()
  const clic = () => {
    if ('href' in cible) demarrer(() => router.push(cible.href))
    else if ('dossier' in cible) (cible.dossier.aDevis ? actions.ouvrirDossier : actions.ouvrirVisite)(cible.dossier.contactId)
    else if ('brief' in cible) brief()
    else if ('contact' in cible) actions.nouveauContact()
    else {
      const f = new FormData()
      if (cible.releve.visiteId) f.set('visiteId', cible.releve.visiteId)
      demarrer(async () => { await nouveauReleve(f) })
    }
  }
  return <button type="button" className={enCours ? `${className} attente8`.trim() : className} aria-busy={enCours || undefined} onClick={clic}>{children}</button>
}
