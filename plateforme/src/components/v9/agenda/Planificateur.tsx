'use client'
/* `planner8(j)` / `book8(e)` : planifier ou déplacer une visite. */
import { useState, type FormEvent } from 'react'
import type { ContactOuvert } from '@/lib/contacts'
import { appeler, useCoque } from '../coque'
import { Comm } from '../contact/Comm'
import { Erreur } from '../ui'

export interface DonneesPlanification { contacts: ContactOuvert[]; familles: string[]; aujourdHui: string; lundi: string }

const fr = (iso: string) => iso.split('-').reverse().join('/')

export function Planificateur({ donnees, contactId, lundiAffiche, apresRendezVous }: {
  donnees: DonneesPlanification
  contactId?: string
  /** Lundi de la semaine affichée dans l'agenda (`monday8()`), pour la date proposée. */
  lundiAffiche: string
  apresRendezVous: (r: { date: string; decalage: number }) => void
}) {
  const { toast, actions } = useCoque()
  const [choisi, setChoisi] = useState(donnees.contacts.find((c) => c.id === contactId)?.id ?? donnees.contacts[0]?.id)
  const [erreur, setErreur] = useState<string | null>(null)
  const [occupe, setOccupe] = useState(false)
  const v = donnees.contacts.find((c) => c.id === choisi) ?? donnees.contacts[0]
  if (!v) return null
  const jour = donnees.aujourdHui
  const date = v.visite && v.visite.date >= jour ? v.visite.date : lundiAffiche > jour ? lundiAffiche : jour
  const famille = v.visite?.famille && donnees.familles.includes(v.visite.famille) ? v.visite.famille : donnees.familles[0]

  async function confirmer(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const corps = { contactId: v.id, date: String(f.get('date')), heure: String(f.get('heure')), famille: String(f.get('famille')), quantite: Number(f.get('quantite')) }
    setOccupe(true); setErreur(null)
    try {
      const r = await appeler<{ visite: { date: string; decalage: number } }>('/api/visites', { json: corps })
      apresRendezVous(r.visite)
      toast(`Rendez-vous enregistré pour le ${fr(r.visite.date)}`)
    } catch (x) {
      setErreur((x as Error).message)
    } finally {
      setOccupe(false)
    }
  }

  return (
    <form onSubmit={confirmer}>
      <label>Contact *<select id="book8" value={v.id} onChange={(e) => { setChoisi(e.target.value); setErreur(null) }}>
        {donnees.contacts.map((a) => <option key={a.id} value={a.id}>{a.prenom} {a.nom}</option>)}
      </select></label>
      <button type="button" className="link" onClick={() => actions.nouveauContact()}>+ Nouveau contact</button>
      <Comm telephone={v.telephone} email={v.email} adresse={v.adresse} />
      {/* Les champs repartent des valeurs du contact choisi (la maquette redessine la fenêtre). */}
      <div className="form" key={v.id}>
        <label>Date *<input id="date8" name="date" type="date" defaultValue={date} required min={jour} /></label>
        <label>Heure *<input id="time8" name="heure" type="time" defaultValue={v.visite?.heure || '10:00'} required /></label>
        <label>Ouvrage<select id="work8" name="famille" defaultValue={famille}>
          {donnees.familles.map((x) => <option key={x} value={x}>{x}</option>)}
        </select></label>
        <label>Quantité *<input id="qty8" name="quantite" type="number" defaultValue={v.visite?.quantite ?? 1} min={0} step="any" required /></label>
      </div>
      <div id="err8">{erreur && <Erreur>{erreur}</Erreur>}</div>
      <button className="action wide" disabled={occupe}>Confirmer le rendez-vous</button>
    </form>
  )
}
