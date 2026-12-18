import type { PrismaClient } from '@/generated/prisma/client'
import { CONTEXTE_VIDE } from '@/lib/releve-service'

/** Crée le relevé du scénario 1 (cahier §12) avec ses ouvrages confirmés, pour Bruno. */
export async function releveScenario1(db: PrismaClient): Promise<string> {
  const contact = await db.contact.create({ data: { atelierId: 'atelier-michel', prenom: 'Test', nom: 'Scenario1', telephone: '', email: 'test@exemple.fr', adresse: '12 rue Plantagenêt, 49100 Angers', ville: 'Angers', responsableId: 'bruno' } })
  const r = await db.releve.create({ data: {
    atelierId: 'atelier-michel', contactId: contact.id, auteurId: 'bruno', statut: 'OUVRAGES_VALIDES', photos: [],
    contexte: { ...CONTEXTE_VIDE, intervention: 'DEPOSE_TOTALE', etage: 3, sansAscenseur: true, logementPlus2Ans: true, nbPoseurs: 3, trajet: { minutes: 22.35, km: 26.1 }, trajetCalcule: true, etape: 4 },
  } })
  await db.ouvrage.createMany({ data: [
    { releveId: r.id, ordre: 0, gammeRef: 'PVC-FEN-CONF-04', designation: 'Fenêtre PVC 2 vantaux', quantite: 2, largeurCm: 125, hauteurCm: 120, confirme: true },
    { releveId: r.id, ordre: 1, gammeRef: 'PVC-PORTE-FEN-05', designation: 'Porte-fenêtre PVC', quantite: 1, largeurCm: 120, hauteurCm: 213, confirme: true },
  ] })
  return r.id
}
