/* Briques de la maquette V9 (index.html, script 0 et 1) : mêmes balises, mêmes classes, mêmes libellés. */
import type { ReactNode } from 'react'

/** Tracés d'icônes de la maquette, dans l'ordre exact du tableau `paths`. */
export const TRACES = [
  'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z', // 0 grille
  'M3 5h18v16H3zM7 3v4M17 3v4M3 10h18', // 1 calendrier
  'M5 2h10l4 4v16H5zM9 10h6M9 14h6M9 18h4', // 2 document
  'M4 16h16l-2-3V9a6 6 0 0 0-12 0v4zM10 20h4', // 3 cloche
  'M2 6h12v11H2zM14 9h4l4 4v4h-8M8 19a2 2 0 1 1-4 0a2 2 0 1 1 4 0M20 19a2 2 0 1 1-4 0a2 2 0 1 1 4 0', // 4 camion
  'M3 6h8m4 0h6M3 12h3m4 0h11M3 18h12m4 0h2M11 4h4v4h-4zM6 10h4v4H6zM15 16h4v4h-4z', // 5 réglages
  'M5 10a6 6 0 1 0 12 0a6 6 0 1 0-12 0M16 15l6 6', // 6 loupe
  'M12 5v14M5 12h14', // 7 plus
  'M10 6l6 6-6 6', // 8 chevron
  'M4 12h16m-6-6 6 6-6 6', // 9 flèche
  'M4 6h16M4 12h16M4 18h16', // 10 menu
  'M4 10a8 8 0 1 1 16 0q0 5-8 12Q4 15 4 10M9 10a3 3 0 1 0 6 0a3 3 0 1 0-6 0', // 11 repère
  'M3 3h18v18H3zM12 3v18M3 12h18', // 12 fenêtre
  'M4 20V12h3v8zM11 20V5h3v15zM18 20v-9h3v9z', // 13 barres
  'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0', // 14 personne
  'M12 2L3 6V12Q4 19 12 22Q20 19 21 12V6ZM8 12l3 3 5-6', // 15 bouclier
]

export function Icone({ i, z = 18 }: { i: number; z?: number }) {
  return (
    <svg width={z} height={z} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={TRACES[i]} />
    </svg>
  )
}

/** `pill(t, c)` : étiquette colorée t0…t5. */
export function Pill({ c = 3, children }: { c?: number; children: ReactNode }) {
  return <span className={`tag t${c}`}>{children}</span>
}

/** `note(t, c)` : encadré d'information (orange) ou `danger`. */
export function Note({ c = '', children, role }: { c?: string; children: ReactNode; role?: string }) {
  return <div className={`note ${c}`} role={role}>{children}</div>
}

/** `error8(t)` */
export function Erreur({ children }: { children: ReactNode }) {
  return <div className="note danger" role="alert">{children}</div>
}

/** `pair(a, b)` : libellé à gauche, valeur en gras à droite. */
export function Pair({ a, b }: { a: ReactNode; b: ReactNode }) {
  return <div className="between"><span>{a}</span><b>{b}</b></div>
}

/** `box(t)` : carte blanche avec marge intérieure. */
export function Box({ children, className = '', id }: { children: ReactNode; className?: string; id?: string }) {
  return <section className={`card pad ${className}`.trim()} id={id}>{children}</section>
}

/** `head(t, s)` : titre de page, sous-titre et date du jour. */
export function Entete({ titre, sousTitre, date }: { titre: ReactNode; sousTitre: ReactNode; date: string }) {
  return (
    <div className="heading">
      <div><h1>{titre}</h1><p>{sousTitre}</p></div>
      <div className="date flex"><Icone i={1} z={16} />{date}</div>
    </div>
  )
}

/** Pied de page de chaque écran. */
export function Pied({ date }: { date: string }) {
  // Phrase « La démo se réinitialise au rechargement » retirée : ici les données sont enregistrées.
  // « Aucune transmission externe » retiré : l'IA (Gemini, Groq) et l'envoi SMTP, quand ils sont configurés, transmettent des données fictives.
  return <footer>Mode démo · Données fictives au {date}.</footer>
}

/** Formats de la maquette. */
export const frDate = (d: Date) => d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' })
export const fmt8 = (x: number) => Number(x).toLocaleString('fr-FR', { maximumFractionDigits: 2 })
export const plural8 = (x: number, t: string) => `${fmt8(x)} ${t}${x > 1 ? 's' : ''}`
/** `money2` : montant en euros avec 2 décimales, depuis des centimes. */
export const money2 = (cents: number) => (cents / 100).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €'
/** `money` : montant arrondi à l'euro, depuis des centimes. */
export const money = (cents: number) => Math.round(cents / 100).toLocaleString('fr-FR', { maximumFractionDigits: 2 }) + ' €'
