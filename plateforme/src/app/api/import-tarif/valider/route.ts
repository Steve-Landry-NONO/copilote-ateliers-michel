import { route } from '@/lib/api'
import { importerGammes, type GammeProposee } from '@/lib/ia/tarif'

export async function POST(req: Request) {
  const corps = (await req.json().catch(() => ({}))) as { fournisseurId?: string; lignes?: Omit<GammeProposee, 'erreurs'>[] }
  return route((s, db) => importerGammes(db, s, corps))
}
