'use client'
/* Enregistre les actions globales de cet écran dans la coque (ouvrirVisite, nouveauContact, modifierContact, planifier). Monté une fois dans app/(app)/layout.tsx. */
import { useRouter } from 'next/navigation'
import { useEffect, useRef } from 'react'
import type { FicheVisite as Fiche } from '@/lib/contacts'
import { appeler, useCoque, type ActionsGlobales } from '../coque'
import { FormulaireContact, type ContactExistant, type DonneesContact } from '../contact/FormulaireContact'
import { FicheVisite } from './FicheVisite'
import { Planificateur, type DonneesPlanification } from './Planificateur'

/** Décalage de semaine affiché dans l'agenda (`week8`), 0 ailleurs. */
function semaineAffichee(): number {
  if (window.location.pathname !== '/agenda') return 0
  return Number.parseInt(new URLSearchParams(window.location.search).get('semaine') ?? '0', 10) || 0
}
const ajouterJours = (iso: string, n: number) => {
  const [a, m, j] = iso.split('-').map(Number)
  const d = new Date(a, m - 1, j + n)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function ActionsAgenda() {
  const { enregistrer, ouvrir, fermer, toast, actions } = useCoque()
  const router = useRouter()
  const autres = useRef<ActionsGlobales>(actions)
  useEffect(() => { autres.current = actions }, [actions])

  useEffect(() => {
    let n = 0
    const echec = (x: unknown) => toast((x as Error).message)

    /** `planner8(j)` */
    async function planifier(contactId?: string) {
      try {
        const d = await appeler<DonneesPlanification>('/api/visites')
        if (!d.contacts.length) return nouveauContact()
        const lundi = ajouterJours(d.lundi, 7 * semaineAffichee())
        ouvrir({
          titre: 'Planifier une visite',
          corps: <Planificateur key={++n} donnees={d} contactId={contactId} lundiAffiche={lundi} apresRendezVous={({ decalage }) => {
            fermer()
            const p = new URLSearchParams(window.location.pathname === '/agenda' ? window.location.search : '')
            p.set('semaine', String(decalage))
            router.push(`/agenda?${p}`)
            router.refresh()
          }} />,
        })
      } catch (x) { echec(x) }
    }

    /** `newLead()` */
    async function nouveauContact() {
      try {
        const d = await appeler<DonneesContact>('/api/contacts')
        ouvrir({ titre: 'Nouveau contact', corps: <FormulaireContact key={++n} donnees={d} apresCreation={(id) => { void planifier(id) }} /> })
      } catch (x) { echec(x) }
    }

    /** `contactForm8(k)` */
    async function modifierContact(contactId: string) {
      try {
        const [d, c] = await Promise.all([appeler<DonneesContact>('/api/contacts'), appeler<{ contact: ContactExistant }>(`/api/contacts/${contactId}`)])
        ouvrir({ titre: 'Modifier le contact', corps: <FormulaireContact key={++n} donnees={d} contact={c.contact} apresCreation={() => {}} /> })
      } catch (x) { echec(x) }
    }

    /** `visitDialog(j)` ; un contact qui a déjà un devis ouvre son dossier. */
    async function ouvrirVisite(contactId: string) {
      try {
        const r = await appeler<{ contact: ContactExistant; fiche: Fiche | null }>(`/api/contacts/${contactId}`)
        if (!r.fiche) return autres.current.ouvrirDossier(contactId)
        ouvrir({ titre: `${r.fiche.prenom} ${r.fiche.nom}`, corps: <FicheVisite key={++n} fiche={r.fiche} /> })
      } catch (x) { echec(x) }
    }

    enregistrer({ planifier: (id) => { void planifier(id) }, nouveauContact: () => { void nouveauContact() }, modifierContact: (id) => { void modifierContact(id) }, ouvrirVisite: (id) => { void ouvrirVisite(id) } })
  }, [enregistrer, ouvrir, fermer, toast, router])

  return null
}
