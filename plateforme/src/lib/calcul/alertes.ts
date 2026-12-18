import type { Alerte, CodeAlerte } from './types'

export const MESSAGES: Record<CodeAlerte, string> = {
  REFERENCE_ABSENTE: 'Référence introuvable dans le catalogue : choisir la gamme dans les options.',
  HORS_ACCORD: 'Fournisseur hors accord-cadre : pas de remise négociée.',
  COTES_HORS_STANDARD: 'Cotes relevées différentes des cotes standard du catalogue : vérifier la fabrication sur mesure.',
  DEPOSE_NON_PRECISEE: 'Type d’intervention non précisé : dépose non comptée.',
  POSEURS_NON_PRECISES: 'Nombre de poseurs non précisé : valeur par défaut utilisée.',
  TRAJET_NON_CALCULE: 'Trajet non calculé : saisir le déplacement au moment de la validation.',
  AGE_LOGEMENT_NON_PRECISE: 'Ancienneté du logement non précisée : TVA réduite à confirmer.',
  COTE_MANQUANTE: 'Cote ou quantité manquante : ouvrage exclu du chiffrage.',
  TROP_D_OUVRAGES: 'Plus de 20 ouvrages : seuls les 20 premiers sont chiffrés.',
  INCERTITUDE_IA: 'Point incertain relevé par la lecture IA.',
  CONSIGNE_RETIREE: 'Texte ressemblant à une consigne retiré des notes.',
  OPTION_INCOMPATIBLE: 'Option incompatible avec ce type d’ouvrage.',
  SW_INCONNU: 'Facteur solaire Sw inconnu : TVA réduite non applicable sans justificatif.',
}

export function alerte(code: CodeAlerte, ligne?: number, detail?: string): Alerte {
  return { code, message: detail ? `${MESSAGES[code]} ${detail}` : MESSAGES[code], ...(ligne !== undefined ? { ligne } : {}) }
}
