import type { PrismaClient } from '@/generated/prisma/client'
import { ErreurMetier } from './acces'
import type { FicheCalculee } from './calcul/types'
import { simulerFiche } from './fiche-service'
import { lireReleve } from './releve-service'
import type { Session } from './session-jeton'

/** Résumé chiffré du relevé, ou message métier si le calcul est impossible (option incompatible…). */
async function simulation(db: PrismaClient, s: Session, id: string): Promise<{ simulation: FicheCalculee | null; erreurSimulation: string | null }> {
  try {
    return { simulation: await simulerFiche(db, s, id), erreurSimulation: null }
  } catch (e) {
    if (e instanceof ErreurMetier) return { simulation: null, erreurSimulation: e.message }
    throw e
  }
}

/** État complet envoyé à l'écran de relevé. */
export async function etatReleve(db: PrismaClient, s: Session, id: string) {
  const base = await lireReleve(db, s, id)
  const [gammes, fournisseurs, options, preferences, fiches, devis, atelier, visite, sim] = await Promise.all([
    db.gamme.findMany({ where: { atelierId: s.atelierId, actif: true }, orderBy: { ref: 'asc' } }),
    db.fournisseur.findMany({ where: { atelierId: s.atelierId } }),
    db.option.findMany({ where: { atelierId: s.atelierId } }),
    db.preferenceFournisseur.findMany({ where: { atelierId: s.atelierId }, orderBy: { rang: 'asc' } }),
    db.fiche.findMany({ where: { releveId: id }, orderBy: { version: 'desc' } }),
    db.devis.findMany({ where: { atelierId: s.atelierId } }),
    db.atelier.findUniqueOrThrow({ where: { id: s.atelierId } }),
    base.releve.visiteId ? db.visite.findUnique({ where: { id: base.releve.visiteId } }) : Promise.resolve(null),
    simulation(db, s, id),
  ])
  const noms = new Map(fournisseurs.map((f) => [f.id, f.nom]))
  const fiche = fiches[0] ?? null
  return {
    ...base,
    catalogue: gammes.map((g) => ({ ref: g.ref, designation: g.designation, categorie: g.categorie, famille: g.famille, fournisseur: noms.get(g.fournisseurId) ?? '', fournisseurId: g.fournisseurId, uw: g.uw, sw: g.sw, largeurStdCm: g.largeurStdCm, hauteurStdCm: g.hauteurStdCm, source: g.source })),
    fournisseurs: fournisseurs.map((f) => ({ id: f.id, nom: f.nom })),
    options,
    preferences,
    fiche,
    versions: fiches.length,
    devis: fiche ? devis.find((d) => d.ficheId === fiche.id) ?? null : null,
    visite: visite ? { debut: visite.debut, titre: visite.titre, famille: visite.famille, quantite: visite.quantite } : null,
    /** Adresse de départ des équipes (itinéraire). */
    depart: atelier.adresse,
    ...sim,
  }
}
export type EtatReleve = Awaited<ReturnType<typeof etatReleve>>
