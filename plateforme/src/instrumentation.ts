import { fuseauParDefaut } from './lib/fuseau'

/** Appelé une fois au démarrage du serveur, avant toute requête. */
export function register() {
  fuseauParDefaut()
}
