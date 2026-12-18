import { redirect } from 'next/navigation'
import { listerComptesDemo } from '@/lib/comptes'
import { getSession } from '@/lib/session'
import { FormulaireConnexion } from './Formulaire'

/** Libellés de la maquette V9 (fonction `login`). */
const ROLES: Record<string, string> = {
  bruno: 'Administrateur · toute l’équipe',
  anais: 'Commerciale · portefeuille personnel',
  nicolas: 'Commercial · portefeuille personnel',
}
const ORDRE = ['bruno', 'anais', 'nicolas']

export default async function Connexion() {
  if (await getSession()) redirect('/')
  const comptes = (await listerComptesDemo()).sort((a, b) => ORDRE.indexOf(a.id) - ORDRE.indexOf(b.id))
  return (
    <div className="locked">
      <div id="entry">
        <div className="portal">
          <div className="cover">
            <img src="/logo-v9.svg" width={158} alt="Ateliers Michel" />
            <div><b>ESPACE COMMERCIAL</b><h1>Du relevé<br />au devis.</h1><p>Les Ateliers Michel · Angers</p></div>
          </div>
          <FormulaireConnexion profils={comptes.map((c) => ({ id: c.id, prenom: c.prenom, email: c.email, role: ROLES[c.id] ?? c.description }))} />
        </div>
      </div>
    </div>
  )
}
