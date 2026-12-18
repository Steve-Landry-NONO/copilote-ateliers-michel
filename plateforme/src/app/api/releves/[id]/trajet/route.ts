import { route } from '@/lib/api'
import { ErreurMetier } from '@/lib/acces'
import { enregistrerReleve, lireReleve } from '@/lib/releve-service'
import { etatReleve } from '@/lib/releve-etat'
import { calculerTrajet } from '@/lib/trajet'

export async function POST(_: Request, ctx: RouteContext<'/api/releves/[id]/trajet'>) {
  const { id } = await ctx.params
  return route(async (s, db) => {
    const { contact } = await lireReleve(db, s, id)
    if (!contact) throw new ErreurMetier('CLIENT_INCOMPLET', 'Adresse du chantier manquante')
    const atelier = await db.atelier.findUniqueOrThrow({ where: { id: s.atelierId } })
    const t = await calculerTrajet(contact.adresse, { lon: atelier.lonDepart, lat: atelier.latDepart })
    await enregistrerReleve(db, s, id, { contexte: { trajet: t ? { minutes: t.minutes, km: t.km } : null, trajetCalcule: !!t } })
    return etatReleve(db, s, id)
  })
}
