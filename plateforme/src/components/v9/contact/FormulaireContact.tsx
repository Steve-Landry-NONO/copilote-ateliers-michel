'use client'
/* `contactForm8(k)` / `saveContact8(e, k)` : nouveau contact ou modification des coordonnées. */
import { useState, type FormEvent } from 'react'
import { appeler, useCoque } from '../coque'
import { Erreur } from '../ui'

export interface DonneesContact {
  adresses: string[]
  responsables: { id: string; prenom: string }[] | null
  origines: string[]
}
export interface ContactExistant { id: string; prenom: string; nom: string; telephone: string; email: string; adresse: string; origine: string; responsableId: string }

const MESSAGE = 'Vérifiez le nom, l’adresse et le téléphone.'

export function FormulaireContact({ donnees, contact, apresCreation }: {
  donnees: DonneesContact
  /** Absent : création. */
  contact?: ContactExistant
  /** Création : ouvre la planification avec ce contact. */
  apresCreation: (contactId: string) => void
}) {
  const { toast, fermer, rafraichir, utilisateur } = useCoque()
  const [erreur, setErreur] = useState<string | null>(null)
  const [occupe, setOccupe] = useState(false)
  const nouveau = !contact

  async function enregistrer(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const val = (k: string) => String(f.get(k) ?? '').trim()
    const corps = {
      prenom: val('prenom'), nom: val('nom'), telephone: val('telephone'), email: val('email'), adresse: val('adresse'), origine: val('origine'),
      ...(nouveau && donnees.responsables ? { responsableId: val('responsableId') } : {}),
    }
    if (!corps.prenom || !corps.nom || !corps.adresse || corps.telephone.replace(/\D/g, '').length < 8) { setErreur(MESSAGE); return }
    setOccupe(true); setErreur(null)
    try {
      if (nouveau) {
        const r = await appeler<{ contact: { id: string } }>('/api/contacts', { json: corps })
        rafraichir(); apresCreation(r.contact.id); toast('Contact créé')
      } else {
        await appeler(`/api/contacts/${contact.id}`, { method: 'PATCH', json: corps })
        fermer(); rafraichir(); toast('Contact mis à jour')
      }
    } catch (x) {
      setErreur((x as Error).message)
    } finally {
      setOccupe(false)
    }
  }

  const origine = Math.max(0, donnees.origines.indexOf(contact?.origine ?? ''))
  return (
    <form onSubmit={enregistrer}>
      <p>* Champs obligatoires</p>
      <div className="form">
        <label>Prénom *<input id="first8" name="prenom" type="text" defaultValue={contact?.prenom ?? ''} required /></label>
        <label>Nom *<input id="name8" name="nom" type="text" defaultValue={contact?.nom ?? ''} required /></label>
        <label>Téléphone *<input id="phone8" name="telephone" type="tel" defaultValue={contact?.telephone ?? ''} required pattern="[+0-9 .()]{8,22}" /></label>
        <label>E-mail *<input id="email8" name="email" type="email" defaultValue={contact?.email ?? ''} required /></label>
        <label>Origine<select id="origin8" name="origine" defaultValue={donnees.origines[origine]}>
          {donnees.origines.map((o) => <option key={o} value={o}>{o}</option>)}
        </select></label>
        {nouveau && donnees.responsables && (
          <label>Responsable<select id="owner8" name="responsableId" defaultValue={utilisateur.id}>
            {donnees.responsables.map((u) => <option key={u.id} value={u.id}>{u.prenom}</option>)}
          </select></label>
        )}
      </div>
      <label>Adresse complète *<input id="address8" name="adresse" type="text" defaultValue={contact?.adresse ?? ''} list="streets8" required /></label>
      <datalist id="streets8">{donnees.adresses.map((a) => <option key={a} value={a} />)}</datalist>
      <div id="err8">{erreur && <Erreur>{erreur}</Erreur>}</div>
      <button className="action wide" disabled={occupe}>{nouveau ? 'Créer et planifier la visite' : 'Enregistrer les modifications'}</button>
    </form>
  )
}
