'use client'
import { useState, type FormEvent } from 'react'
import { appeler, useCoque } from '../coque'
import { Erreur } from '../ui'

/** Bloc « Sécurité du compte » : changement de mot de passe (les autres sessions sont fermées). */
export function ChangerMotDePasse() {
  const { toast } = useCoque()
  const [erreur, setErreur] = useState<string | null>(null)
  const [occupe, setOccupe] = useState(false)
  const envoyer = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    if (f.get('nouveau') !== f.get('confirmation')) { setErreur('Les deux saisies du nouveau mot de passe diffèrent.'); return }
    setOccupe(true); setErreur(null)
    try {
      await appeler('/api/compte/mot-de-passe', { json: { actuel: f.get('actuel'), nouveau: f.get('nouveau') } })
      e.currentTarget?.reset(); toast('Mot de passe modifié · autres sessions fermées')
    } catch (err) { setErreur(err instanceof Error ? err.message : 'Échec de la modification') }
    setOccupe(false)
  }
  return (
    <form onSubmit={envoyer}>
      <label>Mot de passe actuel<input name="actuel" type="password" autoComplete="current-password" required /></label>
      <label>Nouveau mot de passe<input name="nouveau" type="password" autoComplete="new-password" minLength={10} required /></label>
      <label>Confirmation<input name="confirmation" type="password" autoComplete="new-password" minLength={10} required /></label>
      {erreur && <Erreur>{erreur}</Erreur>}
      <button className="action wide" disabled={occupe}>Modifier le mot de passe</button>
    </form>
  )
}

/** Administrateur : actions d'accès sur un membre de l'équipe. */
export function AccesMembre({ id, actif, moi }: { id: string; actif: boolean; moi: boolean }) {
  const { toast, rafraichir } = useCoque()
  const agir = async (action: 'desactiver' | 'reactiver' | 'deconnecter', message: string) => {
    try { await appeler(`/api/equipe/${id}/acces`, { json: { action } }); toast(message); rafraichir() } catch (e) { toast(e instanceof Error ? e.message : 'Action impossible') }
  }
  return (
    <div className="flex">
      {!moi && (actif
        ? <button type="button" className="action outline" onClick={() => agir('desactiver', 'Accès désactivé · sessions fermées')}>Désactiver l’accès</button>
        : <button type="button" className="action outline" onClick={() => agir('reactiver', 'Accès réactivé')}>Réactiver l’accès</button>)}
      {actif && <button type="button" className="action outline" onClick={() => agir('deconnecter', 'Sessions fermées sur tous les appareils')}>Déconnecter partout</button>}
    </div>
  )
}
