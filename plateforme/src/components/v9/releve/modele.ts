/* Brouillon du relevé côté écran (équivalent de l'objet `D` de la maquette) et conversions mm ↔ cm. */
import type { FicheCalculee } from '@/lib/calcul/types'
import type { EtatReleve } from '@/lib/releve-etat'
import type { ContexteReleve, DetailsOuvrage } from '@/lib/releve-service'

export type Etat = EtatReleve
export type Simulation = FicheCalculee
export type Gamme = Etat['catalogue'][number]

export const ETAPES = ['Relevé', 'Ouvrages', 'Logistique', 'Options', 'Fiche', 'Devis']
export const SUIVANTE = ['Vérifier les ouvrages', 'Pose et trajet', 'Choisir les options', 'Contrôler la fiche', 'Valider et voir le devis']
export const BATIMENTS = ['Maison', 'Appartement', 'Local professionnel', 'Autre'] as const
export const INTERVENTIONS = [['DEPOSE_TOTALE', 'Dépose totale'], ['RENOVATION', 'Rénovation'], ['NEUF', 'Neuf'], ['AGENCEMENT', 'Agencement']] as const
export const FINITIONS = ['Blanc 9016', 'Gris 7016', 'Chêne doré', 'Noir 9005']
export const VITRAGES = ['Double', 'Triple', 'Acoustique', 'Sans vitrage']
export const OUVERTURES = ['Battante', 'Coulissante', 'Fixe', 'Oscillo-battante', 'Sans objet']
export const MOTORISATIONS = ['Aucune', 'Filaire', 'Radio', 'Solaire']
export const EQUIPEMENTS = [['aucun', 'Aucun'], ['nacelle', 'Nacelle'], ['echafaudage', 'Échafaudage']] as const
export const TAUX = [0.055, 0.1, 0.2] as const
export const MAX_PHOTOS = 10

export interface Lecture { extrait?: string; largeurCm?: number | null; hauteurCm?: number | null; quantite?: number | null }

export interface OuvrageUI {
  /** Clé locale stable (les ouvrages nouveaux n'ont pas encore d'identifiant). */
  k: string
  id?: string
  gammeRef: string | null
  designation: string
  quantite: number | null
  largeurCm: number | null
  hauteurCm: number | null
  optionsIds: string
  confirme: boolean
  details: DetailsOuvrage
  lecture: Lecture | null
}

export interface Brouillon {
  nomComplet: string
  telephone: string
  email: string
  adresse: string
  contexte: ContexteReleve
  notes: string
  ouvrages: OuvrageUI[]
}

let compteur = 0
export const cleLocale = () => `o${Date.now().toString(36)}${(compteur++).toString(36)}`

export function versBrouillon(e: Etat): Brouillon {
  const c = e.contact
  return {
    nomComplet: c ? `${c.prenom} ${c.nom}`.trim() : '',
    telephone: c?.telephone ?? '', email: c?.email ?? '', adresse: c?.adresse ?? '',
    contexte: e.releve.contexte,
    notes: e.releve.notes,
    ouvrages: e.ouvrages.map((o) => ({
      k: o.id, id: o.id, gammeRef: o.gammeRef, designation: o.designation, quantite: o.quantite, largeurCm: o.largeurCm, hauteurCm: o.hauteurCm,
      optionsIds: o.optionsIds, confirme: o.confirme, details: (o.details ?? {}) as DetailsOuvrage, lecture: (o.lectureIa ?? null) as Lecture | null,
    })),
  }
}

/** Corps du PATCH : « Prénom et nom » est découpé au premier espace ; le client n'est envoyé que complet. */
export function corps(b: Brouillon) {
  const nom = b.nomComplet.trim()
  const i = nom.indexOf(' ')
  const client = nom && b.adresse.trim()
    ? { prenom: i > 0 ? nom.slice(0, i) : '', nom: i > 0 ? nom.slice(i + 1).trim() : nom, telephone: b.telephone, email: b.email, adresse: b.adresse }
    : undefined
  return {
    ...(client ? { client } : {}),
    contexte: b.contexte,
    notes: b.notes,
    ouvrages: b.ouvrages.map(({ k: _k, lecture: _l, ...o }) => o),
  }
}

/** Saisie numérique : vide → null, négatif → 0. */
export function nombre(v: string): number | null {
  if (v.trim() === '') return null
  const n = Number(v.replace(',', '.'))
  return Number.isFinite(n) ? Math.max(0, n) : null
}
export const versMm = (cm: number | null | undefined) => (cm ? Math.round(cm * 10) : null)
export const versCm = (mm: number | null) => (mm ? mm / 10 : null)
export const versEuros = (cents: number | null | undefined) => (cents ? cents / 100 : null)
export const versCents = (euros: number | null) => (euros ? Math.round(euros * 100) : null)

/** Familles du catalogue, celles de la maquette d'abord. */
export function familles(e: Etat): string[] {
  const ordre = ['Fenêtre PVC', 'Baie aluminium', 'Porte-fenêtre PVC', 'Volet roulant']
  const toutes = [...new Set(e.catalogue.map((g) => g.famille))]
  return [...ordre.filter((f) => toutes.includes(f)), ...toutes.filter((f) => !ordre.includes(f))]
}

/** Gammes d'une famille, ordonnées par la préférence fournisseur (rang 1 d'abord). */
export function gammesFamille(e: Etat, famille: string): Gamme[] {
  const rang = (g: Gamme) => e.preferences.find((p) => p.famille === famille && p.fournisseurId === g.fournisseurId)?.rang ?? 99
  return e.catalogue.filter((g) => g.famille === famille).sort((a, b) => rang(a) - rang(b) || a.ref.localeCompare(b.ref))
}

export const gammeDe = (e: Etat, ref: string | null) => (ref ? e.catalogue.find((g) => g.ref === ref) : undefined)

/** Fournisseur préféré (rang 1) pour la famille de la gamme. */
export function prefere(e: Etat, g: Gamme | undefined): boolean {
  if (!g) return false
  return e.preferences.some((p) => p.famille === g.famille && p.fournisseurId === g.fournisseurId && p.rang === 1)
}

/** Index du dessin `diagram` : 0 fenêtre, 1 baie, 2 porte-fenêtre, 3 volet. */
export function dessin(g: Gamme | undefined): number {
  switch (g?.categorie) {
    case 'BAIE': return 1
    case 'PORTE_FENETRE': return 2
    case 'VOLET': return 3
    default: return 0
  }
}

export function ouvrageVide(e: Etat, famille?: string | null, quantite?: number | null): OuvrageUI {
  const f = famille && familles(e).includes(famille) ? famille : familles(e)[0]
  const g = f ? gammesFamille(e, f)[0] : undefined
  return { k: cleLocale(), gammeRef: g?.ref ?? null, designation: f ?? 'Ouvrage', quantite: quantite ?? 1, largeurCm: null, hauteurCm: null, optionsIds: '', confirme: false, details: {}, lecture: null }
}

/** Cotes et quantité renseignées. */
export const complet = (o: OuvrageUI) => !!(o.largeurCm && o.hauteurCm && o.quantite)
