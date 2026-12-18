/* « Ma journée » : fonctions `home(ds, n, k)` et `stats(ds)` de la maquette (rendu serveur). */
import type { ATraiter, Indicateurs, ProchaineVisite } from '@/lib/dossiers'
import { Icone, money, plural8 } from '../ui'
import { Clic } from '../liste/clic'
import { adresse, Responsable } from '../liste/dossiers'

/** Fenêtre en perspective de la carte « Prochaine visite » (SVG de la maquette, à l'identique). */
function Fenetre() {
  return (
    <svg viewBox="0 0 308 278" fill="none" aria-hidden="true">
      <defs>
        <pattern id="g" width="17" height="17" patternUnits="userSpaceOnUse"><path d="M17 0H0V17" stroke="white" opacity=".08" /></pattern>
        <linearGradient id="glass" x2="1" y2="1"><stop stopColor="#ffae62" stopOpacity=".48" /><stop offset="1" stopColor="#ff7822" stopOpacity=".04" /></linearGradient>
      </defs>
      <rect width="308" height="278" fill="url(#g)" />
      <g transform="translate(48 62) skewY(-10)" stroke="#d7d4cb" strokeWidth="1">
        <path fill="url(#glass)" d="M12 12H184V172H12Z" />
        <path d="M0 0H196V184H0ZM6 6H190V178H6ZM12 12H94V172H12ZM102 12H184V172H102ZM17 17H89V167H17ZM107 17H179V167H107ZM196 0l17 10v184H17L0 184M196 184l17 10M201 4v183M208 8v182M92 88v12h-2V88M104 88v12h2V88M-8 184H222M-6 0H226M0 -12V202M196 -12V202" />
        <path strokeDasharray="4 4" d="M17 17L89 92 17 167M179 17L107 92 179 167" />
        <path stroke="#ff8a30" d="M-19 0v184M-27 0h19M-27 184h19M-23 4l8-8M-23 188l8-8M0 208h196M0 199v16M196 199v16M-4 212l8-8M192 212l8-8" />
      </g>
    </svg>
  )
}

/** `div.grid` : carte `section.hero` (prochaine visite) et carte « À traiter ce matin ». */
export function Accueil({ prochaine, aTraiter }: { prochaine: ProchaineVisite | null; aTraiter: ATraiter }) {
  const v = prochaine
  const p = aTraiter.premier
  const n = aTraiter.appels
  const lignes: { a: string; b: string; cible: { href: string } | { dossier: { contactId: string; aDevis: boolean } }; j: number }[] = [
    { a: p.titre, b: p.detail, cible: p.contactId ? { dossier: { contactId: p.contactId, aDevis: p.aDevis } } : { href: '/agenda' }, j: 3 },
    { a: `${n}${n > 1 ? ' appels clients' : ' appel client'}`, b: 'Relances arrivées à échéance', cible: { href: '/relances' }, j: 1 },
    { a: `${aTraiter.prix} prix à confirmer`, b: 'Suivi des fournisseurs', cible: { href: '/prix-fournisseurs' }, j: 4 },
  ]
  const quoi = v && v.visite.quantite && v.visite.famille ? ` · ${v.visite.quantite} × ${v.visite.famille}` : ''
  return (
    <div className="grid">
      <section className="hero">
        <div className="eyebrow"><i className="dot" /> {v ? `Prochaine visite · ${v.heure}` : 'Agenda'}</div>
        <h2>{v ? v.dossier.nom : 'Aucune visite'}</h2>
        <p><Icone i={11} z={16} />{v ? `${v.dossier.ville}${quoi}` : 'Créneau libre'}</p>
        <p>{v ? <Responsable r={v.dossier.responsabilite} /> : 'Relevé sur place'}</p>
        <Clic releve={{ visiteId: v?.visite.id }} className="action">{v ? 'Ouvrir le relevé' : 'Nouveau devis'}<Icone i={9} /></Clic>
        <Fenetre />
      </section>
      <section className="card pad">
        <div className="between"><h2>À traiter ce matin</h2><Clic brief className="link">Brief →</Clic></div>
        {lignes.map((l, i) => (
          <Clic key={i} {...l.cible} className="visit">
            <span className="tile"><Icone i={l.j} /></span>
            <div className="grow"><b className={!i && p.chaud ? 'hot' : ''}>{l.a}</b><small>{l.b}</small></div>
            <Icone i={8} z={15} />
          </Clic>
        ))}
      </section>
    </div>
  )
}

/** `stats(ds)` : icônes `navIcons[j]` des pages visées (2 → document, 5 → barres). */
export function Statistiques({ ind, responsable }: { ind: Indicateurs; responsable?: string }) {
  const cartes: [string, string, string, string, number][] = [
    ['Devis envoyés', String(ind.envoyes), 'Sur la période', adresse('/dossiers', { responsable }), 2],
    ['Transformation', `${Math.round((100 * ind.signes) / (ind.envoyes || 1))} %`, `${plural8(ind.signes, 'signé')} sur ${ind.envoyes}`, '/performances', 13],
    ['Signé HT', money(ind.signeHtCents), 'Sur la période', adresse('/dossiers', { responsable, filtre: 'signes' }), 2],
    ['En attente HT', money(ind.attenteHtCents), 'Envoyés et relancés', adresse('/dossiers', { responsable, filtre: 'en_cours' }), 2],
  ]
  return (
    <div className="stats">
      {cartes.map(([t, v, s, href, i]) => (
        <Clic key={t} href={href} className=""><span className="flex"><Icone i={i} z={16} />{t}</span><strong>{v}</strong><small>{s}</small></Clic>
      ))}
    </div>
  )
}
