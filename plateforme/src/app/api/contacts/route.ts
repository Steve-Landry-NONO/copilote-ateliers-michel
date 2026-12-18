import { route } from '@/lib/api'
import { creerContactV9, donneesFormulaireContact, type SaisieContact } from '@/lib/contacts'

/** Données du formulaire contact (contactForm8) : adresses visibles, responsables (Bruno), origines. */
export async function GET() {
  return route(async (s, db) => donneesFormulaireContact(db, s))
}

/** Nouveau contact (saveContact8). La ville est déduite de l'adresse. */
export async function POST(req: Request) {
  const corps = (await req.json().catch(() => ({}))) as SaisieContact
  return route(async (s, db) => ({ contact: await creerContactV9(db, s, corps) }))
}
