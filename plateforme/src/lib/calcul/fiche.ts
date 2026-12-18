import { arrondirCents, pctDe } from '../money'
import { alerte } from './alertes'
import { tvaChoisie, tvaPourLigne } from './tva'
import type { Alerte, EntreeFiche, FicheCalculee, LigneCalculee, LigneDetail } from './types'

const MAX_OUVRAGES = 20
const TOLERANCE_COTE_CM = 1
/** Au-delà de cette durée aller (et plus d'une journée), le déplacement se chiffre à la main. */
const GRAND_DEPLACEMENT_MIN = 90
const r2 = (x: number) => Math.round(x * 100) / 100
const fr = (x: number) => x.toLocaleString('fr-FR', { maximumFractionDigits: 2 })

export const BLOQUANT_PLAFOND = 'Visite technique requise · majorations hors plafond.'
export const BLOQUANT_GRAND_DEPLACEMENT = 'Grand déplacement à chiffrer manuellement.'
export const BLOQUANT_EFFECTIF = 'Vérifier l’effectif et les véhicules.'

/** Calcul déterministe de la fiche (cahier §7, corrections E1 E2 E4 E5 E6 E7, règles V9). Aucun effet de bord. */
export function calculerFiche(e: EntreeFiche): FicheCalculee {
  const { contexte: c, params: p } = e
  const alertes: Alerte[] = []
  const bloquants: string[] = []
  const sources = new Set<string>()
  const detail: LigneDetail[] = []

  if (c.intervention === null) alertes.push(alerte('DEPOSE_NON_PRECISEE'))
  if (c.nbPoseurs === null) alertes.push(alerte('POSEURS_NON_PRECISES'))
  if (c.logementPlus2Ans === null) alertes.push(alerte('AGE_LOGEMENT_NON_PRECISE'))
  if (e.lignes.length > MAX_OUVRAGES) alertes.push(alerte('TROP_D_OUVRAGES'))

  const nbPoseurs = c.nbPoseurs ?? p.poseursParDefaut
  const accesPct = c.accesDifficile || (c.sansAscenseur && (c.etage ?? 0) >= 2) ? p.majAccesPct : 0
  const centrePct = c.hyperCentre ? p.majCentrePct : 0
  // Plafond des majorations : au-delà, la majoration est plafonnée et une visite technique est requise.
  if (accesPct + centrePct > p.plafondMajorationPct) bloquants.push(BLOQUANT_PLAFOND)
  const majPose = Math.min(accesPct + centrePct, p.plafondMajorationPct) / 100
  const majDepose = c.intervention === 'DEPOSE_TOTALE' ? p.majDeposePct / 100 : 0
  if (accesPct) sources.add(`MAJ-CHNT-ACCES-08 (+${p.majAccesPct} %)`)
  if (centrePct) sources.add(`MAJ-CHNT-CENTRE-09 (+${p.majCentrePct} %)`)
  if (majDepose) sources.add(`MAJ-CHNT-DEPOSE-07 (+${p.majDeposePct} %)`)

  const lignes: LigneCalculee[] = []
  let hBase = 0, hPose = 0, hDepose = 0, moBrut = 0
  e.lignes.slice(0, MAX_OUVRAGES).forEach((l, index) => {
    const g = l.gammeRef ? e.gammes.get(l.gammeRef) : undefined
    if (!g) { alertes.push(alerte('REFERENCE_ABSENTE', index, l.designation)); return }
    if (!l.quantite || !l.largeurCm || !l.hauteurCm) { alertes.push(alerte('COTE_MANQUANTE', index, l.designation)); return }
    const f = e.fournisseurs.get(g.fournisseurId)
    const accordValide = !!f && f.accordActif && (!f.finAccord || f.finAccord >= e.date)
    if (f && !f.interne && !accordValide) alertes.push(alerte('HORS_ACCORD', index, f.nom))
    const remisePct = accordValide ? f!.remisePct : 0

    const [a, b] = [l.largeurCm, l.hauteurCm].sort((x, y) => x - y)
    const [sa, sb] = [g.largeurStdCm, g.hauteurStdCm].sort((x, y) => x - y)
    if (Math.abs(a - sa) > TOLERANCE_COTE_CM || Math.abs(b - sb) > TOLERANCE_COTE_CM) {
      alertes.push(alerte('COTES_HORS_STANDARD', index, `${l.largeurCm} × ${l.hauteurCm} relevé, ${g.largeurStdCm} × ${g.hauteurStdCm} au catalogue.`))
    }

    const surface = (l.largeurCm * l.hauteurCm) / 10000
    const achat = Math.max(g.prixAchatMinCents, g.prixAchatM2Cents * surface)
    const catalogue = achat * (1 - remisePct / 100) * g.coefMarge
    const indicatif = !!l.surMesure
    const pu = indicatif
      ? (l.prixIndicatifCents && l.prixIndicatifCents > 0 ? arrondirCents(l.prixIndicatifCents) : arrondirCents(catalogue * (1 + p.surMesurePct / 100))) + arrondirCents(l.optionsCents)
      : arrondirCents(catalogue + l.optionsCents)
    if (indicatif) sources.add(`${g.ref} — sur mesure, prix indicatif à confirmer par le fournisseur`)

    // Habillage : cotes plus grandes que le standard, ouvrage standard (pas en sur-mesure).
    const plusGrand = a > sa + TOLERANCE_COTE_CM || b > sb + TOLERANCE_COTE_CM
    const ml = (2 * (g.largeurStdCm + g.hauteurStdCm)) / 100
    const habillageCents = !indicatif && plusGrand ? arrondirCents(p.habillageMlCents * ml * l.quantite) : 0

    const uw = l.uw !== undefined && l.uw !== null ? l.uw : g.uw
    const sw = l.sw !== undefined && l.sw !== null ? l.sw : g.sw
    const indication = tvaPourLigne({ ...g, uw, sw }, c)
    const tva = l.tauxTva ? tvaChoisie(l.tauxTva, g.categorie, indication) : indication
    if (l.tauxTva && l.tauxTva !== indication.taux) sources.add(`${g.ref} — TVA ${fr(l.tauxTva * 100)} % choisie par le commercial`)
    if ((g.categorie === 'FENETRE' || g.categorie === 'PORTE_FENETRE') && sw === null && tva.taux !== 0.2) {
      alertes.push(alerte('SW_INCONNU', index))
    }

    const base = g.tempsPoseH * l.quantite
    const pose = base * (1 + majPose)
    const depose = base * majDepose
    hBase += base; hPose += pose; hDepose += depose
    moBrut += (pose + depose) * (g.tauxHoraireCents ?? p.tauxHoraireCents)
    sources.add(`${g.ref} — ${g.source}`)

    const designation = l.designation || g.designation
    lignes.push({
      index, gammeRef: g.ref, designation, categorie: g.categorie, quantite: l.quantite,
      largeurCm: l.largeurCm, hauteurCm: l.hauteurCm, puHtCents: pu, totalHtCents: pu * l.quantite, tauxTva: tva.taux,
      regleTva: tva.code, uw, sw, remiseFournisseurPct: remisePct, fournisseur: f?.nom ?? '', heures: r2(pose + depose), source: g.source,
      habillageCents, indicatif,
    })
    detail.push({ libelle: `${l.quantite} × ${designation}${indicatif ? ' · indicatif' : ''}`, montantCents: pu * l.quantite })
    if (habillageCents) detail.push({ libelle: `Habillage · ${fr(r2(ml * l.quantite))} ml`, montantCents: habillageCents })
  })

  // Heures : saisies (avant majorations) ou calculées ; « heures corrigées » au point de contrôle priment sur tout.
  const saisies = (c.heuresPose ?? null) !== null || (c.heuresDepose ?? null) !== null
  const poseH = c.heuresPose !== undefined && c.heuresPose !== null ? c.heuresPose * (1 + majPose) : hPose
  const deposeH = c.heuresDepose !== undefined && c.heuresDepose !== null ? c.heuresDepose : hDepose
  if (saisies) sources.add('Heures de pose et de dépose saisies par le commercial')
  const hCalcule = hPose + hDepose
  const tauxMoyen = hCalcule > 0 ? moBrut / hCalcule : p.tauxHoraireCents
  const corrigees = !!c.heuresCorrigees && c.heuresCorrigees > 0
  const H = corrigees ? c.heuresCorrigees! : poseH + deposeH
  const moCents = arrondirCents(H * tauxMoyen)
  if (corrigees || poseH + deposeH === 0) {
    if (moCents) detail.push({ libelle: `Main-d’œuvre · ${fr(r2(H))} h`, montantCents: moCents })
  } else {
    const partPose = arrondirCents((moCents * poseH) / (poseH + deposeH))
    detail.push({ libelle: `Pose · ${fr(r2(poseH))} h`, montantCents: partPose })
    if (deposeH > 0) detail.push({ libelle: `Dépose · ${fr(r2(deposeH))} h`, montantCents: moCents - partPose })
  }
  const nbJours = Math.max(1, H / (p.heuresParJour * nbPoseurs))
  const allersRetours = Math.ceil(nbJours - 1e-9)

  // Flotte : une place par poseur, un véhicule de plus pour le matériel lourd ou la grue, sauf saisie.
  const auto = Math.ceil(nbPoseurs / Math.max(1, p.placesVehicule)) + (c.materielLourd || c.grue ? 1 : 0)
  const nbVehicules = c.nbVehicules !== undefined && c.nbVehicules !== null ? c.nbVehicules : auto
  if (!Number.isInteger(nbPoseurs) || nbPoseurs < 1 || !Number.isInteger(nbVehicules) || nbVehicules < 1) bloquants.push(BLOQUANT_EFFECTIF)

  const minutesTrajet = c.trajet?.minutes ?? 0
  const grandDeplacement = minutesTrajet > GRAND_DEPLACEMENT_MIN && allersRetours > 1
  let deplacementCents = 0
  let libelleTrajet = 'Trajet non calculé'
  if (c.deplacementSaisiCents && c.deplacementSaisiCents > 0) {
    deplacementCents = c.deplacementSaisiCents
    libelleTrajet = 'Déplacement saisi'
    sources.add('Déplacement saisi au point de contrôle')
  } else if (!c.trajet) {
    alertes.push(alerte('TRAJET_NON_CALCULE'))
  } else if (grandDeplacement) {
    libelleTrajet = `Grand déplacement · ${c.trajet.minutes.toFixed(0)} min aller`
    if (c.grandDeplacementCents && c.grandDeplacementCents > 0) {
      deplacementCents = c.grandDeplacementCents
      sources.add('Grand déplacement chiffré par le commercial')
    } else bloquants.push(BLOQUANT_GRAND_DEPLACEMENT)
  } else if (c.trajet.minutes > p.seuilTrajetMin) {
    deplacementCents = arrondirCents(c.trajet.km * 2 * nbJours * p.coutKmCents * Math.max(1, nbVehicules) + nbPoseurs * p.forfaitDeplacementPoseurJourCents * nbJours)
    libelleTrajet = `Trajet · ${c.trajet.minutes.toFixed(0)} min aller`
    sources.add(`Trajet ${c.trajet.minutes.toFixed(0)} min, ${c.trajet.km.toFixed(1)} km aller`)
  } else {
    libelleTrajet = `Trajet · ${c.trajet.minutes.toFixed(0)} min aller · offert`
    sources.add(`Trajet ${c.trajet.minutes.toFixed(0)} min ≤ ${p.seuilTrajetMin} min : déplacement absorbé`)
  }
  detail.push({ libelle: libelleTrajet, montantCents: deplacementCents })

  const repasCents = arrondirCents((H + ((minutesTrajet * 2) / 60) * nbJours * nbPoseurs) * p.repasParHeureCents)
  detail.push({ libelle: 'Restauration', montantCents: repasCents })
  const equipementCents = p.equipementCents[c.equipement] ?? 0
  if (equipementCents) detail.push({ libelle: 'Matériel et manutention', montantCents: equipementCents })
  const grueCents = c.grue ? p.grueCents : 0
  if (grueCents) { detail.push({ libelle: 'Location de grue', montantCents: grueCents }); sources.add('Location de grue · paramètres de l’entreprise') }
  const fraisAnnexesCents = c.fraisAnnexesCents && c.fraisAnnexesCents > 0 ? arrondirCents(c.fraisAnnexesCents) : 0
  if (fraisAnnexesCents) detail.push({ libelle: 'Frais annexes', montantCents: fraisAnnexesCents })

  const habillageCents = lignes.reduce((s, l) => s + l.habillageCents, 0)
  const fournituresCents = lignes.reduce((s, l) => s + l.totalHtCents + l.habillageCents, 0)
  const energieCents = pctDe(fournituresCents + deplacementCents, p.energiePct)
  detail.push({ libelle: `Surcharge énergie · ${fr(p.energiePct)} %`, montantCents: energieCents })

  const sousTotal = fournituresCents + moCents + deplacementCents + repasCents + equipementCents + grueCents + fraisAnnexesCents + energieCents
  const remiseCents = pctDe(sousTotal, c.remiseCommercialePct)
  if (remiseCents) detail.push({ libelle: `Remise client ${fr(c.remiseCommercialePct)} %`, montantCents: -remiseCents })
  const totalHtCents = sousTotal - remiseCents

  // TVA par taux : postes annexes répartis au prorata des fournitures de chaque taux, reste sur le plus gros taux.
  const parTaux = new Map<number, number>()
  for (const l of lignes) parTaux.set(l.tauxTva, (parTaux.get(l.tauxTva) ?? 0) + l.totalHtCents + l.habillageCents)
  const taux = [...parTaux.keys()].sort((x, y) => x - y)
  const tva: FicheCalculee['tva'] = []
  if (taux.length) {
    let reste = totalHtCents
    taux.forEach((t, i) => {
      const baseCents = i === taux.length - 1 ? reste : arrondirCents((totalHtCents * parTaux.get(t)!) / (fournituresCents || 1))
      reste -= baseCents
      tva.push({ taux: t, baseCents, montantCents: arrondirCents(baseCents * t) })
    })
  }
  const totalTvaCents = tva.reduce((s, t) => s + t.montantCents, 0)
  const totalTtcCents = totalHtCents + totalTvaCents

  return {
    lignes, heures: { base: r2(hBase), pose: r2(poseH), depose: r2(deposeH), total: r2(H) }, nbJours, nbPoseurs,
    fournituresCents, moCents, deplacementCents, repasCents, equipementCents, energieCents, remiseCents, totalHtCents,
    tva, totalTvaCents, totalTtcCents, acompteCents: pctDe(totalTtcCents, p.acomptePct), alertes, sources: [...sources],
    habillageCents, fraisAnnexesCents, grueCents, nbVehicules, allersRetours, grandDeplacement, indicatif: lignes.some((l) => l.indicatif),
    bloquants, detail,
  }
}
