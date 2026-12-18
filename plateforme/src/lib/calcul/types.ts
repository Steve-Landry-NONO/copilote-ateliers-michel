export type CategorieProduit = 'FENETRE' | 'PORTE_FENETRE' | 'BAIE' | 'PORTE_ENTREE' | 'VOLET' | 'AGENCEMENT'
export type Intervention = 'DEPOSE_TOTALE' | 'RENOVATION' | 'NEUF' | 'AGENCEMENT'
export type Equipement = 'aucun' | 'nacelle' | 'echafaudage'

export interface ParametresAtelier {
  tauxHoraireCents: number
  heuresParJour: number
  poseursParDefaut: number
  seuilTrajetMin: number
  coutKmCents: number
  forfaitDeplacementPoseurJourCents: number
  repasParHeureCents: number
  energiePct: number
  majAccesPct: number
  majCentrePct: number
  majDeposePct: number
  acomptePct: number
  validiteJours: number
  relanceJours: number[]
  equipementCents: Record<Equipement, number>
  /** Habillage HT par mètre linéaire de périmètre (cotes plus grandes que le standard). */
  habillageMlCents: number
  /** Places par véhicule, pour calculer la flotte. */
  placesVehicule: number
  /** Forfait de location de grue HT. */
  grueCents: number
  /** Au-delà de ce cumul de majorations (accès + centre), visite technique requise. */
  plafondMajorationPct: number
  /** Majoration indicative du prix catalogue pour un ouvrage sur mesure. */
  surMesurePct: number
}

export interface GammeCalcul {
  ref: string
  designation: string
  categorie: CategorieProduit
  fournisseurId: string
  prixAchatM2Cents: number
  prixAchatMinCents: number
  coefMarge: number
  tempsPoseH: number
  tauxHoraireCents: number | null
  uw: number | null
  sw: number | null
  deltaR: number | null
  largeurStdCm: number
  hauteurStdCm: number
  source: string
}

export interface FournisseurCalcul {
  id: string
  nom: string
  accordActif: boolean
  remisePct: number
  finAccord: Date | null
  interne: boolean
}

export interface ContexteChantier {
  intervention: Intervention | null
  etage: number | null
  sansAscenseur: boolean
  hyperCentre: boolean
  logementPlus2Ans: boolean | null
  equipement: Equipement
  nbPoseurs: number | null
  trajet: { minutes: number; km: number } | null
  remiseCommercialePct: number
  heuresCorrigees?: number | null
  deplacementSaisiCents?: number | null
  /** Accès difficile : majoration d'accès appliquée à la pose. */
  accesDifficile?: boolean
  fraisAnnexesCents?: number | null
  grue?: boolean
  materielLourd?: boolean
  /** Nombre de véhicules saisi ; null = calcul automatique. */
  nbVehicules?: number | null
  /** Heures de pose et de dépose saisies (avant majorations) : remplacent les heures calculées. */
  heuresPose?: number | null
  heuresDepose?: number | null
  /** Montant HT du grand déplacement (aller > 90 min et plus d'une journée). */
  grandDeplacementCents?: number | null
}

export interface LigneEntree {
  gammeRef: string | null
  designation: string
  quantite: number | null
  largeurCm: number | null
  hauteurCm: number | null
  optionsCents: number
  /** Demande de sur-mesure : prix indicatif, demande de prix au fournisseur à la validation. */
  surMesure?: boolean
  /** Prix indicatif HT par unité saisi (hors options) ; sinon prix catalogue majoré. */
  prixIndicatifCents?: number | null
  /** TVA choisie par le commercial ; sinon indication par la règle. */
  tauxTva?: 0.055 | 0.1 | 0.2 | null
  /** Performances saisies aux options ; remplacent celles du catalogue. */
  uw?: number | null
  sw?: number | null
}

export type CodeAlerte =
  | 'REFERENCE_ABSENTE' | 'HORS_ACCORD' | 'COTES_HORS_STANDARD' | 'DEPOSE_NON_PRECISEE' | 'POSEURS_NON_PRECISES'
  | 'TRAJET_NON_CALCULE' | 'AGE_LOGEMENT_NON_PRECISE' | 'COTE_MANQUANTE' | 'TROP_D_OUVRAGES' | 'INCERTITUDE_IA'
  | 'CONSIGNE_RETIREE' | 'OPTION_INCOMPATIBLE' | 'SW_INCONNU'

export interface Alerte { code: CodeAlerte; message: string; ligne?: number }

export interface LigneCalculee {
  index: number
  gammeRef: string
  designation: string
  categorie: CategorieProduit
  quantite: number
  largeurCm: number
  hauteurCm: number
  puHtCents: number
  totalHtCents: number
  tauxTva: number
  regleTva: string
  uw: number | null
  sw: number | null
  remiseFournisseurPct: number
  fournisseur: string
  heures: number
  source: string
  /** Habillage HT de la ligne (toutes unités). */
  habillageCents: number
  /** Prix sur mesure, à confirmer par le fournisseur. */
  indicatif: boolean
}

export interface LigneDetail { libelle: string; montantCents: number }

export interface FicheCalculee {
  lignes: LigneCalculee[]
  heures: { base: number; pose: number; depose: number; total: number }
  nbJours: number
  nbPoseurs: number
  fournituresCents: number
  moCents: number
  deplacementCents: number
  repasCents: number
  equipementCents: number
  energieCents: number
  remiseCents: number
  totalHtCents: number
  tva: { taux: number; baseCents: number; montantCents: number }[]
  totalTvaCents: number
  totalTtcCents: number
  acompteCents: number
  alertes: Alerte[]
  sources: string[]
  habillageCents: number
  fraisAnnexesCents: number
  grueCents: number
  nbVehicules: number
  allersRetours: number
  grandDeplacement: boolean
  /** Au moins une ligne sur mesure : total estimatif. */
  indicatif: boolean
  /** Points qui empêchent la validation de la fiche. */
  bloquants: string[]
  /** Lignes du résumé chiffré ; leur somme fait le total HT. */
  detail: LigneDetail[]
}

export interface EntreeFiche {
  lignes: LigneEntree[]
  gammes: Map<string, GammeCalcul>
  fournisseurs: Map<string, FournisseurCalcul>
  contexte: ContexteChantier
  params: ParametresAtelier
  date: Date
}
