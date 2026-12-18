import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import type { PrismaClient } from '@/generated/prisma/client'
import { ErreurMetier, exigerContact } from './acces'
import type { Equipement, Intervention } from './calcul/types'
import type { CacheIaStore, AnalyseReleve } from './ia/releve'
import { analyserReleve } from './ia/releve'
import type { FichierIa, IaProvider } from './ia/provider'
import type { Session } from './session-jeton'

export { ErreurMetier }

export interface ContexteReleve {
  batiment: 'Maison' | 'Appartement' | 'Local professionnel' | 'Autre' | null
  intervention: Intervention | null
  etage: number | null
  sansAscenseur: boolean
  hyperCentre: boolean
  logementPlus2Ans: boolean | null
  equipement: Equipement
  nbPoseurs: number | null
  acces: string
  fournisseurPrefere: string | null
  trajet: { minutes: number; km: number } | null
  trajetCalcule: boolean
  deplacementSaisiCents: number | null
  remiseCommercialePct: number
  heuresCorrigees: number | null
  etape: number
  incertitudes: string[]
  consignesRetirees: string[]
  /** Logistique V9. */
  accesDifficile: boolean
  fraisAnnexesCents: number | null
  grue: boolean
  materielLourd: boolean
  /** null = nombre de véhicules calculé automatiquement. */
  nbVehicules: number | null
  heuresPose: number | null
  heuresDepose: number | null
  grandDeplacementCents: number | null
  commentaireInterne: string
}

export const CONTEXTE_VIDE: ContexteReleve = {
  batiment: null, intervention: null, etage: null, sansAscenseur: false, hyperCentre: false, logementPlus2Ans: null,
  equipement: 'aucun', nbPoseurs: null, acces: '', fournisseurPrefere: null, trajet: null, trajetCalcule: false,
  deplacementSaisiCents: null, remiseCommercialePct: 0, heuresCorrigees: null, etape: 1, incertitudes: [], consignesRetirees: [],
  accesDifficile: false, fraisAnnexesCents: null, grue: false, materielLourd: false, nbVehicules: null, heuresPose: null, heuresDepose: null,
  grandDeplacementCents: null, commentaireInterne: '',
}

/** Détails libres d'un ouvrage (Ouvrage.details) : finition, sur-mesure, options et TVA choisie. */
export interface DetailsOuvrage {
  finition?: string
  surMesure?: boolean
  /** Prix indicatif HT par unité, hors options. */
  prixIndicatifCents?: number | null
  tauxTva?: 0.055 | 0.1 | 0.2 | null
  vitrage?: string
  ouverture?: string
  ral?: string
  quincaillerie?: string
  motorisation?: string
  accessoire?: string
  uw?: number | null
  sw?: number | null
  /** Options HT par unité, saisies sur tarif vérifié. */
  optionsHtCents?: number | null
}

const TAUX_TVA = [0.055, 0.1, 0.2] as const
const montant = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.round(v) : null)
const mesure = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : null)
const texte = (v: unknown) => (typeof v === 'string' ? v.slice(0, 200) : undefined)

/** Nettoie les détails reçus du navigateur : montants positifs en centimes, TVA parmi les trois taux. */
export function nettoyerDetails(d: unknown): DetailsOuvrage {
  const x = (d && typeof d === 'object' ? d : {}) as Record<string, unknown>
  const r: DetailsOuvrage = {
    surMesure: x.surMesure === true,
    prixIndicatifCents: montant(x.prixIndicatifCents),
    tauxTva: TAUX_TVA.find((t) => t === x.tauxTva) ?? null,
    uw: mesure(x.uw), sw: mesure(x.sw), optionsHtCents: montant(x.optionsHtCents),
  }
  for (const k of ['finition', 'vitrage', 'ouverture', 'ral', 'quincaillerie', 'motorisation', 'accessoire'] as const) {
    const t = texte(x[k])
    if (t !== undefined) r[k] = t
  }
  return r
}

export interface OuvrageSaisi {
  id?: string
  gammeRef: string | null
  designation: string
  quantite: number | null
  largeurCm: number | null
  hauteurCm: number | null
  optionsIds?: string
  confirme: boolean
  /** Nettoyé à l’enregistrement (voir nettoyerDetails). */
  details?: DetailsOuvrage | unknown
}

export interface ClientSaisi { prenom: string; nom: string; telephone: string; email: string; adresse: string }

export interface PhotoReleve { nom: string; mime: string; chemin: string }

/** Racine des fichiers ; STOCKAGE_DIR permet aux tests d'écrire ailleurs. */
/** Sur Vercel, seul /tmp est inscriptible (et éphémère) : les PDF y sont régénérés à la demande. */
const racine = () => path.resolve(process.env.STOCKAGE_DIR || (process.env.VERCEL ? '/tmp/ateliers-michel' : path.join(process.cwd(), 'storage')))

async function chargerReleve(db: PrismaClient, s: Session, id: string) {
  const r = await db.releve.findUnique({ where: { id } })
  if (!r || r.atelierId !== s.atelierId) throw new ErreurMetier('INTROUVABLE', 'Relevé introuvable', 404)
  if (r.contactId) await exigerContact(db, s, r.contactId)
  else if (s.role !== 'ADMIN' && r.auteurId !== s.userId) throw new ErreurMetier('INTROUVABLE', 'Relevé introuvable', 404)
  return r
}

export async function creerReleve(db: PrismaClient, s: Session, e: { visiteId?: string; contactId?: string }): Promise<string> {
  let contactId = e.contactId ?? ''
  if (e.visiteId) {
    const v = await db.visite.findUnique({ where: { id: e.visiteId } })
    if (!v || v.atelierId !== s.atelierId) throw new ErreurMetier('INTROUVABLE', 'Visite introuvable', 404)
    contactId = v.contactId
    const existant = await db.releve.findFirst({ where: { visiteId: v.id } })
    if (existant) return existant.id
  }
  if (contactId) await exigerContact(db, s, contactId)
  const r = await db.releve.create({ data: {
    atelierId: s.atelierId, contactId, visiteId: e.visiteId ?? null, auteurId: s.userId, statut: 'BROUILLON',
    contexte: CONTEXTE_VIDE as object, photos: [],
  } })
  return r.id
}

export async function lireReleve(db: PrismaClient, s: Session, id: string) {
  const r = await chargerReleve(db, s, id)
  const contact = r.contactId ? await db.contact.findUnique({ where: { id: r.contactId } }) : null
  const ouvrages = await db.ouvrage.findMany({ where: { releveId: id }, orderBy: { ordre: 'asc' } })
  return {
    releve: { ...r, contexte: { ...CONTEXTE_VIDE, ...(r.contexte as object) } as ContexteReleve, photos: (r.photos ?? []) as unknown as PhotoReleve[] },
    contact,
    ouvrages,
  }
}

/** Un trajet n'est retenu que si durée et distance sont toutes deux renseignées ; sinon il est « non calculé ». */
export function trajetValide(t: { minutes: number; km: number } | null | undefined): { minutes: number; km: number } | null {
  return t && t.minutes > 0 && t.km > 0 ? t : null
}

/** Un devis ne se chiffre que sur des ouvrages confirmés, cotés et quantifiés. */
export function verifierOuvrages(ouvrages: { confirme: boolean; largeurCm: number | null; hauteurCm: number | null; quantite: number | null }[]): void {
  if (!ouvrages.length) throw new ErreurMetier('AUCUN_OUVRAGE', 'Ajoutez au moins un ouvrage')
  if (ouvrages.some((o) => !o.confirme || !o.largeurCm || !o.hauteurCm || !o.quantite)) {
    throw new ErreurMetier('COTES_A_VERIFIER', 'Cotes à vérifier : confirmez chaque ouvrage avec sa largeur, sa hauteur et sa quantité')
  }
}

export async function enregistrerReleve(db: PrismaClient, s: Session, id: string, p: {
  client?: ClientSaisi; contexte?: Partial<ContexteReleve>; notes?: string; ouvrages?: OuvrageSaisi[]; etape?: number
  /** Chemins des photos à garder (les autres sont retirées du relevé). */
  photos?: string[]
  /** null = mémo vocal supprimé. */
  memo?: null
}): Promise<void> {
  const r = await chargerReleve(db, s, id)
  let contactId = r.contactId
  if (p.client) {
    if (!p.client.nom.trim() || !p.client.adresse.trim()) throw new ErreurMetier('CLIENT_INCOMPLET', 'Nom et adresse complète obligatoires')
    const ville = p.client.adresse.match(/\d{5}\s+(.+)$/)?.[1]?.trim() ?? ''
    const donnees = { ...p.client, ville }
    if (contactId) await db.contact.update({ where: { id: contactId }, data: donnees })
    else contactId = (await db.contact.create({ data: { ...donnees, atelierId: s.atelierId, responsableId: s.userId } })).id
  }
  if (p.ouvrages) {
    const gardes = p.ouvrages.filter((o) => o.id).map((o) => o.id!)
    await db.ouvrage.deleteMany({ where: { releveId: id, id: { notIn: gardes } } })
    for (const [ordre, o] of p.ouvrages.entries()) {
      const data = {
        ordre, gammeRef: o.gammeRef, designation: o.designation, quantite: o.quantite, largeurCm: o.largeurCm, hauteurCm: o.hauteurCm,
        optionsIds: o.optionsIds ?? '', confirme: o.confirme, ...(o.details !== undefined ? { details: nettoyerDetails(o.details) as object } : {}),
      }
      // updateMany borné au relevé : un identifiant d'un autre relevé ne peut pas être modifié.
      if (o.id) await db.ouvrage.updateMany({ where: { id: o.id, releveId: id }, data })
      else await db.ouvrage.create({ data: { ...data, releveId: id } })
    }
  }
  // L'étape ne s'avance que par p.etape (contrôlée) : jamais par le contexte envoyé.
  const { etape: _ignoree, ...contexteSaisi } = p.contexte ?? {}
  const contexte = { ...CONTEXTE_VIDE, ...(r.contexte as object), ...contexteSaisi } as ContexteReleve
  contexte.trajet = trajetValide(contexte.trajet)
  contexte.remiseCommercialePct = Math.min(Math.max(Number(contexte.remiseCommercialePct) || 0, 0), 50)
  if (p.etape !== undefined) {
    // Passer à la logistique vaut validation des ouvrages par le commercial : ils doivent être confirmés et cotés.
    if (p.etape >= 3) verifierOuvrages(await db.ouvrage.findMany({ where: { releveId: id } }))
    if (p.etape >= 2 && !contactId) throw new ErreurMetier('CLIENT_INCOMPLET', 'Renseignez le client et l’adresse du chantier')
    contexte.etape = Math.max(contexte.etape, p.etape)
  }
  await db.releve.update({ where: { id }, data: {
    contactId, contexte: contexte as object, ...(p.notes !== undefined ? { notes: p.notes } : {}),
    ...(p.photos ? { photos: ((r.photos ?? []) as unknown as PhotoReleve[]).filter((x) => p.photos!.includes(x.chemin)) as object[] } : {}),
    ...(p.memo === null ? { memo: null } : {}),
    statut: contexte.etape >= 4 ? 'OUVRAGES_VALIDES' : r.statut,
  } })
}

const ID_RELEVE = /^[A-Za-z0-9_-]{1,64}$/

/** Écrit un fichier du relevé, après contrôle d'accès : rien n'est écrit pour un relevé inconnu ou d'un collègue. */
export async function enregistrerFichier(db: PrismaClient, s: Session, releveId: string, nom: string, mime: string, contenu: Buffer): Promise<PhotoReleve> {
  if (!ID_RELEVE.test(releveId)) throw new ErreurMetier('INTROUVABLE', 'Relevé introuvable', 404)
  await chargerReleve(db, s, releveId)
  const dossier = cheminStockage(path.join(s.atelierId, releveId))
  await mkdir(dossier, { recursive: true })
  const sur = `${Date.now()}-${nom.replace(/[^\w.-]/g, '_')}`
  await writeFile(path.join(dossier, sur), contenu)
  return { nom, mime, chemin: `${s.atelierId}/${releveId}/${sur}` }
}

/** Sert une photo ou le mémo d'un relevé accessible ; tout autre chemin, même dans le dossier, est introuvable. */
export async function lireFichierReleve(db: PrismaClient, s: Session, chemin: string[]): Promise<{ contenu: Buffer; mime: string }> {
  const [atelierId, releveId] = chemin
  if (atelierId !== s.atelierId || !releveId || !ID_RELEVE.test(releveId)) throw new ErreurMetier('INTROUVABLE', 'Fichier introuvable', 404)
  const r = await chargerReleve(db, s, releveId)
  const voulu = chemin.join('/')
  const memo = r.memo ? (JSON.parse(r.memo) as PhotoReleve) : null
  const f = [...((r.photos ?? []) as unknown as PhotoReleve[]), ...(memo ? [memo] : [])].find((p) => p.chemin === voulu)
  if (!f) throw new ErreurMetier('INTROUVABLE', 'Fichier introuvable', 404)
  return { contenu: await readFile(cheminStockage(f.chemin)), mime: f.mime }
}

export function cheminStockage(relatif: string): string {
  const base = racine()
  const absolu = path.resolve(base, relatif)
  if (!absolu.startsWith(base + path.sep)) throw new ErreurMetier('INTERDIT', 'Chemin invalide', 403)
  return absolu
}

/** Lecture IA du relevé : crée des ouvrages NON confirmés ; les réponses du formulaire priment sur l'IA. */
export async function analyserLeReleve(db: PrismaClient, s: Session, id: string,
  e: { notes: string; fichiers: FichierIa[]; photos?: PhotoReleve[]; memo?: PhotoReleve },
  deps: { provider?: IaProvider; cache?: CacheIaStore } = {},
): Promise<AnalyseReleve> {
  const r = await chargerReleve(db, s, id)
  const ctx = { ...CONTEXTE_VIDE, ...(r.contexte as object) } as ContexteReleve
  const anciennes = (r.photos ?? []) as unknown as PhotoReleve[]
  const ancienMemo = r.memo ? (JSON.parse(r.memo) as PhotoReleve) : null
  // Les pièces déjà déposées accompagnent toute nouvelle analyse (l'IA relit l'ensemble du relevé).
  const dejaDeposes: FichierIa[] = []
  for (const p of [...anciennes, ...(!e.memo && ancienMemo ? [ancienMemo] : [])]) {
    try { dejaDeposes.push({ mime: p.mime, base64: (await readFile(cheminStockage(p.chemin))).toString('base64') }) } catch { /* fichier disparu : ignoré */ }
  }
  const photos = [...anciennes, ...(e.photos ?? [])]
  await db.releve.update({ where: { id }, data: { notes: e.notes, photos: photos as object[], ...(e.memo ? { memo: JSON.stringify(e.memo) } : {}) } })
  e = { ...e, fichiers: [...dejaDeposes, ...e.fichiers] }

  const gammes = await db.gamme.findMany({ where: { atelierId: s.atelierId, actif: true } })
  const fournisseurs = new Map((await db.fournisseur.findMany({ where: { atelierId: s.atelierId } })).map((f) => [f.id, f.nom]))
  const a = await analyserReleve({
    notes: e.notes, fichiers: e.fichiers, fournisseurPrefere: ctx.fournisseurPrefere ?? undefined,
    catalogue: gammes.map((g) => ({ ref: g.ref, designation: g.designation, categorie: g.categorie, fournisseur: fournisseurs.get(g.fournisseurId) ?? '' })),
  }, deps)
  if (a.source === 'indisponible') return a

  await db.ouvrage.deleteMany({ where: { releveId: id, confirme: false } })
  const deja = await db.ouvrage.count({ where: { releveId: id } })
  for (const [i, o] of a.ouvrages.entries()) {
    await db.ouvrage.create({ data: {
      releveId: id, ordre: deja + i, gammeRef: o.reference, designation: o.designation || 'Ouvrage', quantite: o.quantite,
      largeurCm: o.largeurCm, hauteurCm: o.hauteurCm, confirme: false, lectureIa: o as object,
    } })
  }
  const lu = a.contexte
  const fusion: ContexteReleve = {
    ...ctx,
    intervention: ctx.intervention ?? (lu.deposeTotale === true ? 'DEPOSE_TOTALE' : lu.deposeTotale === false ? 'RENOVATION' : null),
    etage: ctx.etage ?? lu.etage,
    sansAscenseur: ctx.sansAscenseur || lu.sansAscenseur === true,
    hyperCentre: ctx.hyperCentre || lu.hyperCentre === true,
    logementPlus2Ans: ctx.logementPlus2Ans ?? lu.logementPlus2Ans,
    equipement: ctx.equipement !== 'aucun' ? ctx.equipement : (lu.equipement ?? 'aucun'),
    nbPoseurs: ctx.nbPoseurs ?? lu.nbPoseurs,
    incertitudes: a.incertitudes,
    consignesRetirees: a.consignesRetirees,
  }
  await db.releve.update({ where: { id }, data: { contexte: fusion as object, analyse: { transcription: a.transcription, source: a.source } } })
  return a
}
