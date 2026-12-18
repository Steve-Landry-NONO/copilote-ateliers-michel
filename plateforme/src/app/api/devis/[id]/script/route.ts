import { route } from '@/lib/api'
import { chargerDevis } from '@/lib/devis-service'
import { redigerScriptRelance } from '@/lib/ia/assistant'
import { formatEuros } from '@/lib/money'

/** Script d'appel proposé par l'IA (repli : modèle fixe). */
export async function POST(_: Request, ctx: RouteContext<'/api/devis/[id]/script'>) {
  const { id } = await ctx.params
  return route(async (s, db) => {
    const { devis, contact } = await chargerDevis(db, s, id)
    const jours = devis.envoyeLe ? Math.max(0, Math.round((Date.now() - devis.envoyeLe.getTime()) / 86400000)) : 0
    const texte = await redigerScriptRelance({
      client: `${contact.prenom} ${contact.nom}`, numero: devis.numero, totalTtc: formatEuros(devis.totalTtcCents).replace(/[\u202f\u00a0]/g, ' '),
      nbRelances: devis.nbRelances, joursDepuisEnvoi: jours,
    })
    return { texte }
  })
}
