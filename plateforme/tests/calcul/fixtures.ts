import type { ContexteChantier, FournisseurCalcul, GammeCalcul, ParametresAtelier } from '@/lib/calcul/types'

export const PARAMS: ParametresAtelier = {
  tauxHoraireCents: 5500, heuresParJour: 7, poseursParDefaut: 2, seuilTrajetMin: 45, coutKmCents: 65,
  forfaitDeplacementPoseurJourCents: 1250, repasParHeureCents: 200, energiePct: 3.5, majAccesPct: 15, majCentrePct: 10,
  majDeposePct: 25, acomptePct: 30, validiteJours: 30, relanceJours: [3], equipementCents: { aucun: 0, nacelle: 45000, echafaudage: 28000 },
  habillageMlCents: 1800, placesVehicule: 2, grueCents: 140000, plafondMajorationPct: 30, surMesurePct: 15,
}

const g = (x: Partial<GammeCalcul> & Pick<GammeCalcul, 'ref' | 'categorie' | 'fournisseurId' | 'prixAchatM2Cents' | 'prixAchatMinCents' | 'coefMarge' | 'tempsPoseH' | 'largeurStdCm' | 'hauteurStdCm'>): GammeCalcul =>
  ({ designation: x.ref, tauxHoraireCents: null, uw: null, sw: null, deltaR: null, source: 'test', ...x })

export const GAMMES = new Map<string, GammeCalcul>([
  ['PVC-FEN-CONF-04', g({ ref: 'PVC-FEN-CONF-04', categorie: 'FENETRE', fournisseurId: 'deceuninck', prixAchatM2Cents: 19333, prixAchatMinCents: 14500, coefMarge: 1.5, tempsPoseH: 2, uw: 1.15, sw: 0.4, largeurStdCm: 125, hauteurStdCm: 120 })],
  ['PVC-PORTE-FEN-05', g({ ref: 'PVC-PORTE-FEN-05', categorie: 'PORTE_FENETRE', fournisseurId: 'deceuninck', prixAchatM2Cents: 18605, prixAchatMinCents: 24000, coefMarge: 1.48, tempsPoseH: 3, uw: 1.2, sw: 0.4, largeurStdCm: 120, hauteurStdCm: 215 })],
  ['BOIS-FEN-MELEZE-13', g({ ref: 'BOIS-FEN-MELEZE-13', categorie: 'FENETRE', fournisseurId: 'millet', prixAchatM2Cents: 38245, prixAchatMinCents: 30500, coefMarge: 1.48, tempsPoseH: 3, uw: 1.25, sw: 0.4, largeurStdCm: 145, hauteurStdCm: 110 })],
  ['AGENC-DRESSING-10', g({ ref: 'AGENC-DRESSING-10', categorie: 'AGENCEMENT', fournisseurId: 'interne', prixAchatM2Cents: 25000, prixAchatMinCents: 62500, coefMarge: 1.65, tempsPoseH: 7, tauxHoraireCents: 6000, largeurStdCm: 250, hauteurStdCm: 200 })],
])

export const FOURNISSEURS = new Map<string, FournisseurCalcul>([
  ['deceuninck', { id: 'deceuninck', nom: 'Deceuninck', accordActif: true, remisePct: 5, finAccord: new Date('2026-12-31T23:59:59'), interne: false }],
  ['millet', { id: 'millet', nom: 'Millet Portes & Fenêtres', accordActif: false, remisePct: 0, finAccord: new Date('2026-06-30T23:59:59'), interne: false }],
  ['interne', { id: 'interne', nom: 'Atelier Michel (Fabrication)', accordActif: false, remisePct: 0, finAccord: null, interne: true }],
])

export const CONTEXTE_S1: ContexteChantier = {
  intervention: 'DEPOSE_TOTALE', etage: 3, sansAscenseur: true, hyperCentre: false, logementPlus2Ans: true,
  equipement: 'aucun', nbPoseurs: 3, trajet: { minutes: 22.35, km: 26.1 }, remiseCommercialePct: 0,
}

export const LIGNES_S1 = [
  { gammeRef: 'PVC-FEN-CONF-04', designation: 'Fenêtre PVC 2 vantaux', quantite: 2, largeurCm: 125, hauteurCm: 120, optionsCents: 0 },
  { gammeRef: 'PVC-PORTE-FEN-05', designation: 'Porte-fenêtre PVC', quantite: 1, largeurCm: 120, hauteurCm: 213, optionsCents: 0 },
]

export const DATE = new Date('2026-12-18T10:00:00')
