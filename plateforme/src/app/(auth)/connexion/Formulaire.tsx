'use client'
import { useActionState, useRef, useState } from 'react'
import { Erreur, Icone } from '@/components/v9/ui'
import { connecter, type EtatConnexion } from './actions'

interface Profil { id: string; prenom: string; email: string; role: string }

/** Connexion par e-mail et mot de passe. Les profils ne font que préremplir l'e-mail. */
export function FormulaireConnexion({ profils }: { profils: Profil[] }) {
  const [etat, agir, enCours] = useActionState<EtatConnexion, FormData>(connecter, {})
  const [email, setEmail] = useState(etat.email ?? '')
  const mdp = useRef<HTMLInputElement>(null)
  const choisir = (p: Profil) => { setEmail(p.email); mdp.current?.focus() }
  return (
    <form className="profiles login8" action={agir}>
      <h2>Se connecter</h2>
      <p>Accès réservé à l’équipe des Ateliers Michel.</p>
      <div className="who8">
        {profils.map((p) => (
          <button key={p.id} type="button" className={`visit${email === p.email ? ' chosen' : ''}`} onClick={() => choisir(p)}>
            <span className="avatar">{p.prenom[0]}</span>
            <span className="grow"><b>{p.prenom}</b><small>{p.role.split(' · ')[0]}</small></span>
            <Icone i={9} />
          </button>
        ))}
      </div>
      <label>E-mail<input name="email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
      <label>Mot de passe<input ref={mdp} name="motDePasse" type="password" autoComplete="current-password" required /></label>
      {etat.erreur && <Erreur>{etat.erreur}</Erreur>}
      <button className="action wide" disabled={enCours}>{enCours ? 'Connexion…' : 'Se connecter'}</button>
      <small>Session sécurisée de 12 heures · données de démonstration fictives.</small>
    </form>
  )
}
