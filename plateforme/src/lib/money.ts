/** Montants en centimes entiers. Arrondi « half up » au centime. */
export function arrondirCents(x: number): number {
  // Corrige les erreurs binaires (ex. 0.49999999) avant l'arrondi.
  const corrige = Math.round(x * 1e6) / 1e6
  return corrige >= 0 ? Math.floor(corrige + 0.5) : -Math.floor(-corrige + 0.5)
}

export function pctDe(cents: number, pct: number): number {
  return arrondirCents((cents * pct) / 100)
}

const formateur = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' })

export function formatEuros(cents: number): string {
  return formateur.format(cents / 100)
}
