'use client'
/* Carte de l'agenda (`agenda()`) : semaine du lundi au samedi, navigation, événements cliquables. */
import { useRouter } from 'next/navigation'
import type { JourAgenda } from '@/lib/agenda'
import { useCoque } from '../coque'

const fr = (iso: string) => iso.split('-').reverse().join('/')

export function Semaine({ lundi, samedi, jours, total, decalage, responsable }: {
  lundi: string; samedi: string; jours: JourAgenda[]; total: number; decalage: number; responsable?: string
}) {
  const { actions } = useCoque()
  const router = useRouter()
  const aller = (n: number) => {
    const p = new URLSearchParams()
    if (n) p.set('semaine', String(n))
    if (responsable) p.set('responsable', responsable)
    router.push(`/agenda${p.size ? `?${p}` : ''}`)
  }
  const planifier = () => actions.planifier()
  return (
    <section className="card pad">
      <div className="between wrap8"><h2>{fr(lundi)} — {fr(samedi)}</h2><button type="button" className="action" onClick={planifier}>Planifier une visite</button></div>
      <div className="pills part">
        <button type="button" className="action outline" onClick={() => aller(decalage - 1)}>← Précédente</button>
        <button type="button" className="action outline" onClick={() => aller(0)}>Aujourd’hui</button>
        <button type="button" className="action outline" onClick={() => aller(decalage + 1)}>Suivante →</button>
      </div>
      <div className="week8">
        {jours.map((j) => (
          <section key={j.date} className={j.aujourdHui ? 'today8' : ''}>
            <b>{j.libelle}</b>
            {j.evenements.map((e, k) => (
              <button key={k} type="button" className={`evt8 t${e.type}`}
                onClick={() => (e.type === 1 ? actions.ouvrirVisite(e.contactId) : actions.ouvrirDossier(e.contactId))}>
                <b>{e.heure} · {e.label}</b><br />{e.nom}
              </button>
            ))}
          </section>
        ))}
      </div>
      {!total && <><p>Aucune visite cette semaine.</p><button type="button" className="action" onClick={planifier}>Planifier une visite</button></>}
    </section>
  )
}

/** `scopeBar()` : filtre de portefeuille, pour Bruno seulement. */
export function BarrePortee({ equipe, moi, choisi, decalage }: { equipe: { id: string; prenom: string }[]; moi: { id: string; prenom: string }; choisi?: string; decalage: number }) {
  const router = useRouter()
  const choix = [{ id: '', t: 'Toute l’équipe' }, { id: moi.id, t: `Mes dossiers · ${moi.prenom}` }, ...equipe.filter((u) => u.id !== moi.id).map((u) => ({ id: u.id, t: u.prenom }))]
  const aller = (id: string) => {
    const p = new URLSearchParams()
    if (decalage) p.set('semaine', String(decalage))
    if (id) p.set('responsable', id)
    router.push(`/agenda${p.size ? `?${p}` : ''}`)
  }
  return (
    <div className="scope6"><small>Responsable actuel</small><div className="tabs">
      {choix.map((c) => <button key={c.t} type="button" className={(choisi ?? '') === c.id ? 'chosen' : ''} onClick={() => aller(c.id)}>{c.t}</button>)}
    </div></div>
  )
}
