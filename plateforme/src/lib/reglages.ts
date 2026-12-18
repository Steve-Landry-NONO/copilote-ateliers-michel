import { z } from 'zod'
import type { PrismaClient } from '@/generated/prisma/client'
import { ErreurMetier, peutVoirContact, responsablesVisibles } from './acces'
import type { Session } from './session-jeton'

function exigerAdmin(s: Session) {
  if (s.role !== 'ADMIN') throw new ErreurMetier('ADMIN_SEULEMENT', 'Réservé à l’administrateur', 403)
}

const pct = z.number({ error: 'nombre attendu' }).min(0, { error: 'entre 0 et 100' }).max(100, { error: 'entre 0 et 100' })
const cents = z.number({ error: 'nombre attendu' }).int({ error: 'montant invalide' }).min(0, { error: 'doit être positif' })
const entier = (min: number, max: number) => z.number({ error: 'nombre attendu' }).int({ error: 'nombre entier attendu' })
  .min(min, { error: `entre ${min} et ${max}` }).max(max, { error: `entre ${min} et ${max}` })
/** Libellés des champs : ceux de la carte « Paramètres » de la maquette (`settings`), repris dans les messages d'erreur. */
export const LIBELLES: Record<string, string> = {
  // Main-d’œuvre
  tauxHoraireCents: 'Taux horaire HT (€)', heuresParJour: 'Journée (h)', repasParHeureCents: 'Repas (€ / h)', habillageMlCents: 'Habillage HT (€ / m)',
  // Déplacements
  coutKmCents: 'Indemnité HT (€ / km)', seuilTrajetMin: 'Franchise (min)', placesVehicule: 'Places par véhicule', grueCents: 'Location grue HT (€)',
  // Majorations
  energiePct: 'Énergie (%)', majAccesPct: 'Accès (%)', majCentrePct: 'Centre-ville (%)', plafondMajorationPct: 'Plafond (%)', surMesurePct: 'Sur-mesure (%)',
  // Devis et relances
  seuilRevisionHtCents: 'Seuil HT (€)', seuilRevisionPct: 'Seuil TTC (%)', validiteJours: 'Validité (jours)', acomptePct: 'Acompte (%)',
  relanceJours: 'Relances (jours)', revisionMois: 'Révision (mois)',
  // Hors maquette, toujours utilisés par le moteur
  poseursParDefaut: 'Poseurs par défaut', forfaitDeplacementPoseurJourCents: 'Forfait poseur / jour', majDeposePct: 'Dépose totale (%)',
  equipementNacelleCents: 'Nacelle', equipementEchafaudageCents: 'Échafaudage',
}
/** Champs modifiables (montants en centimes). */
export const SchemaParametres = z.object({
  tauxHoraireCents: cents.min(1, { error: 'doit être supérieur à zéro' }), heuresParJour: z.number({ error: 'nombre attendu' }).min(1, { error: 'entre 1 et 24' }).max(24, { error: 'entre 1 et 24' }),
  repasParHeureCents: cents, habillageMlCents: cents,
  coutKmCents: cents, seuilTrajetMin: z.number({ error: 'nombre attendu' }).min(0, { error: 'doit être positif' }), placesVehicule: entier(1, 9), grueCents: cents,
  energiePct: pct, majAccesPct: pct, majCentrePct: pct, plafondMajorationPct: pct, surMesurePct: pct,
  seuilRevisionHtCents: cents, seuilRevisionPct: pct, validiteJours: entier(1, 365), acomptePct: pct,
  relanceJours: z.string({ error: 'texte attendu' }).regex(/^\d+(,\d+)*$/, { error: 'séparer les jours par une virgule (ex. 3,7,14)' }), revisionMois: entier(1, 60),
  poseursParDefaut: entier(1, 10), forfaitDeplacementPoseurJourCents: cents, majDeposePct: pct,
  equipementNacelleCents: cents, equipementEchafaudageCents: cents,
}).partial().strict()
export type ModifParametres = z.infer<typeof SchemaParametres>

export async function modifierParametres(db: PrismaClient, s: Session, entree: unknown, date: Date = new Date()) {
  exigerAdmin(s)
  const r = SchemaParametres.safeParse(entree)
  if (!r.success) throw new ErreurMetier('PARAMETRE_INVALIDE', r.error.issues.map((i) => `${LIBELLES[String(i.path[0])] ?? (i.path.join('.') || 'Champ inconnu')} : ${i.message}`).join(' · '))
  const u = await db.utilisateur.findUniqueOrThrow({ where: { id: s.userId } })
  return db.parametres.update({ where: { atelierId: s.atelierId }, data: { ...r.data, modifiePar: `${u.prenom} ${u.nom}`, modifieLe: date } })
}

export async function ordonnerPreferences(db: PrismaClient, s: Session, e: { famille?: string; fournisseurIds?: string[] }) {
  exigerAdmin(s)
  if (!e.famille || !Array.isArray(e.fournisseurIds)) throw new ErreurMetier('PREFERENCE_INVALIDE', 'Famille et fournisseurs requis')
  const connus = await db.fournisseur.count({ where: { atelierId: s.atelierId, id: { in: e.fournisseurIds } } })
  if (connus !== new Set(e.fournisseurIds).size || connus !== e.fournisseurIds.length) throw new ErreurMetier('FOURNISSEUR_INCONNU', 'Fournisseur inconnu ou en double')
  // `rank8` ne fait que réordonner : la liste doit reprendre exactement les fournisseurs de la famille.
  const actuels = await db.preferenceFournisseur.findMany({ where: { atelierId: s.atelierId, famille: e.famille } })
  if (!actuels.length) throw new ErreurMetier('FAMILLE_INCONNUE', 'Famille de produits inconnue')
  const memes = actuels.length === e.fournisseurIds.length && actuels.every((p) => e.fournisseurIds!.includes(p.fournisseurId))
  if (!memes) throw new ErreurMetier('PREFERENCE_INVALIDE', 'L’ordre doit reprendre tous les fournisseurs de la famille')
  await db.$transaction([
    db.preferenceFournisseur.deleteMany({ where: { atelierId: s.atelierId, famille: e.famille } }),
    db.preferenceFournisseur.createMany({ data: e.fournisseurIds.map((fournisseurId, i) => ({ atelierId: s.atelierId, famille: e.famille!, fournisseurId, rang: i + 1 })) }),
  ])
  return { ok: true }
}

const JOUR = 86_400_000
export type DemandeAffichee = {
  id: string; designation: string; gammeRef: string; devisNumero: string; client: string; demandeLe: Date; delaiJours: number
  echeance: Date; enRetard: boolean; statut: string; relances: number; prixConfirmeCents: number | null; devisSigne: boolean
}

/** Demandes de prix groupées par fournisseur (en attente d'abord). */
export async function listerDemandesPrix(db: PrismaClient, s: Session, date: Date = new Date()) {
  const [demandes, fournisseurs] = await Promise.all([
    db.demandePrix.findMany({ where: { atelierId: s.atelierId }, orderBy: { demandeLe: 'asc' } }),
    db.fournisseur.findMany({ where: { atelierId: s.atelierId } }),
  ])
  const visibles = await responsablesVisibles(db, s, date)
  const devis = await db.devis.findMany({ where: { id: { in: demandes.map((d) => d.devisId) } } })
  const contacts = await db.contact.findMany({ where: {
    id: { in: devis.map((d) => d.contactId) }, ...(visibles === 'tous' ? {} : { responsableId: { in: visibles } }),
  } })
  const parDevis = new Map(devis.map((d) => [d.id, d]))
  const parContact = new Map(contacts.map((c) => [c.id, c]))
  const groupes = new Map<string, { fournisseurId: string; fournisseur: string; email: string | null; demandes: DemandeAffichee[] }>()
  for (const d of demandes) {
    const dv = parDevis.get(d.devisId)
    const c = dv ? parContact.get(dv.contactId) : undefined
    if (!c) continue
    const f = fournisseurs.find((x) => x.id === d.fournisseurId)
    const g = groupes.get(d.fournisseurId) ?? { fournisseurId: d.fournisseurId, fournisseur: f?.nom ?? '—', email: f?.email ?? null, demandes: [] }
    const echeance = new Date(d.demandeLe.getTime() + d.delaiJours * JOUR)
    g.demandes.push({
      id: d.id, designation: d.designation, gammeRef: d.gammeRef, devisNumero: dv?.numero ?? '—', client: c ? `${c.prenom} ${c.nom}` : '—',
      demandeLe: d.demandeLe, delaiJours: d.delaiJours, echeance, enRetard: d.statut === 'ATTENTE' && echeance < date, statut: d.statut,
      relances: d.relances, prixConfirmeCents: d.prixConfirmeCents, devisSigne: dv?.statut === 'SIGNE',
    })
    groupes.set(d.fournisseurId, g)
  }
  for (const g of groupes.values()) g.demandes.sort((a, b) => Number(b.statut === 'ATTENTE') - Number(a.statut === 'ATTENTE'))
  return [...groupes.values()]
}

export async function actionDemandePrix(db: PrismaClient, s: Session, id: string, a: { action?: string; prixConfirmeCents?: number }, date: Date = new Date()) {
  const d = await db.demandePrix.findFirst({ where: { id, atelierId: s.atelierId } })
  if (!d) throw new ErreurMetier('INTROUVABLE', 'Demande de prix introuvable', 404)
  const dv = await db.devis.findUnique({ where: { id: d.devisId } })
  if (!dv || !(await peutVoirContact(db, s, dv.contactId, date))) throw new ErreurMetier('INTROUVABLE', 'Demande de prix introuvable', 404)
  if (d.statut !== 'ATTENTE') throw new ErreurMetier('DEJA_CONFIRMEE', 'Ce prix est déjà confirmé')
  if (a.action === 'relancer') return db.demandePrix.update({ where: { id }, data: { relances: d.relances + 1 } })
  if (a.action === 'confirmer') {
    if (!Number.isInteger(a.prixConfirmeCents) || a.prixConfirmeCents! <= 0) throw new ErreurMetier('PRIX_INVALIDE', 'Saisissez le prix confirmé par le fournisseur')
    return db.demandePrix.update({ where: { id }, data: { statut: 'CONFIRME', prixConfirmeCents: a.prixConfirmeCents, confirmeLe: date } })
  }
  throw new ErreurMetier('ACTION_INCONNUE', 'Action inconnue')
}
