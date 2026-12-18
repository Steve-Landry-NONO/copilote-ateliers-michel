/** L'atelier travaille à l'heure de Paris : le serveur (UTC sur Vercel) s'y aligne, sauf choix explicite. */
export function fuseauParDefaut(env: Record<string, string | undefined> = process.env): void {
  if (!env.TZ || /^:?UTC$/i.test(env.TZ)) env.TZ = 'Europe/Paris'
}
