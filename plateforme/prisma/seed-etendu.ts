import type { PrismaClient } from '../src/generated/prisma/client'

/*
 * Jeu de données élargi pour la démo (fictif) : s'ajoute au seed de base, qui reste celui des tests.
 * - historique sur six mois (signés, refusés, expirés) pour que Performances ait de la matière ;
 * - portefeuilles plus fournis pour chaque commercial ;
 * - semaine d'agenda remplie (sans toucher à la journée du script vidéo).
 */

const ATELIER = 'atelier-michel'

function jour(base: Date, decalage: number, h = 9, m = 0): Date {
  const d = new Date(base)
  d.setDate(d.getDate() + decalage)
  d.setHours(h, m, 0, 0)
  return d
}

const sansAccent = (s: string) => s.toLowerCase().normalize('NFD').replace(/[^a-z]/g, '')

type Statut = 'ENVOYE' | 'RELANCE' | 'SIGNE' | 'REFUSE' | 'EXPIRE'
interface Ligne {
  prenom: string; nom: string; ville: string; adresse: string; resp: 'bruno' | 'anais' | 'nicolas'; origine: string
  /** Devis éventuel : numéro complet, statut, TTC en centimes, jours relatifs. */
  devis?: { n: string; statut: Statut; ttc: number; taux?: number; envoye?: number; cloture?: number; relance?: number; nb?: number; motif?: string; pose?: number }
  /** Visite éventuelle (jours relatifs, heure). */
  visite?: { j: number; h: number; m?: number; famille: string; quantite: number }
  /** Contact créé il y a n jours. */
  cree: number
}

const LIGNES: Ligne[] = [
  // Historique : six derniers mois.
  { prenom: 'Hugo', nom: 'Lemoine', ville: 'Angers', adresse: '14 rue Toussaint, 49100 Angers', resp: 'bruno', origine: 'Recommandation', cree: 170,
    devis: { n: 'DEV-2607-011', statut: 'SIGNE', ttc: 684000, envoye: -160, cloture: -150, pose: -120 } },
  { prenom: 'Camille', nom: 'Fournier', ville: 'Saint-Barthélemy-d’Anjou', adresse: '7 rue de la Paperie, 49124 Saint-Barthélemy-d’Anjou', resp: 'anais', origine: 'Site internet', cree: 165,
    devis: { n: 'DEV-2607-014', statut: 'REFUSE', ttc: 297000, envoye: -155, cloture: -140, motif: 'Concurrence' } },
  { prenom: 'Nathan', nom: 'Guérin', ville: 'Cholet', adresse: '33 avenue Gambetta, 49300 Cholet', resp: 'nicolas', origine: 'Salon', cree: 150,
    devis: { n: 'DEV-2608-006', statut: 'SIGNE', ttc: 452000, envoye: -138, cloture: -128, pose: -100 } },
  { prenom: 'Chloé', nom: 'Bonnet', ville: 'Angers', adresse: '9 rue Volney, 49100 Angers', resp: 'anais', origine: 'Téléphone', cree: 140,
    devis: { n: 'DEV-2608-019', statut: 'EXPIRE', ttc: 189000, envoye: -130, cloture: -100 } },
  { prenom: 'Thomas', nom: 'Morel', ville: 'Les Ponts-de-Cé', adresse: '21 rue David d’Angers, 49130 Les Ponts-de-Cé', resp: 'bruno', origine: 'Agence', cree: 120,
    devis: { n: 'DEV-2609-008', statut: 'SIGNE', ttc: 1126000, envoye: -110, cloture: -97, pose: -60 } },
  { prenom: 'Manon', nom: 'Girard', ville: 'Murs-Erigné', adresse: '3 chemin des Noues, 49610 Murs-Erigné', resp: 'nicolas', origine: 'Site internet', cree: 115,
    devis: { n: 'DEV-2609-015', statut: 'REFUSE', ttc: 358000, envoye: -105, cloture: -90, motif: 'Prix' } },
  { prenom: 'Louis', nom: 'Faure', ville: 'Angers', adresse: '56 rue Desjardins, 49100 Angers', resp: 'anais', origine: 'Recommandation', cree: 95,
    devis: { n: 'DEV-2610-004', statut: 'SIGNE', ttc: 274000, taux: 0.055, envoye: -85, cloture: -78, pose: -40 } },
  { prenom: 'Julie', nom: 'André', ville: 'Écouflant', adresse: '11 rue de la Mairie, 49000 Écouflant', resp: 'bruno', origine: 'Site internet', cree: 88,
    devis: { n: 'DEV-2610-013', statut: 'REFUSE', ttc: 412000, envoye: -80, cloture: -66, motif: 'Délai' } },
  { prenom: 'Antoine', nom: 'Mercier', ville: 'Brissac Loire Aubance', adresse: '2 place de la République, 49320 Brissac Loire Aubance', resp: 'nicolas', origine: 'Téléphone', cree: 70,
    devis: { n: 'DEV-2611-007', statut: 'SIGNE', ttc: 538000, envoye: -62, cloture: -50, pose: 12 } },
  { prenom: 'Sarah', nom: 'Lambert', ville: 'Angers', adresse: '18 boulevard du Roi René, 49100 Angers', resp: 'anais', origine: 'Salon', cree: 60,
    devis: { n: 'DEV-2611-016', statut: 'SIGNE', ttc: 326000, envoye: -48, cloture: -37, pose: 20 } },
  { prenom: 'Maxime', nom: 'Chevalier', ville: 'Saumur', adresse: '40 rue d’Orléans, 49400 Saumur', resp: 'bruno', origine: 'Recommandation', cree: 55,
    devis: { n: 'DEV-2611-022', statut: 'EXPIRE', ttc: 241000, envoye: -50, cloture: -20 } },
  { prenom: 'Pauline', nom: 'Robert', ville: 'Avrillé', adresse: '5 rue des Mimosas, 49240 Avrillé', resp: 'nicolas', origine: 'Site internet', cree: 45,
    devis: { n: 'DEV-2611-028', statut: 'REFUSE', ttc: 198000, envoye: -38, cloture: -25, motif: 'Autre' } },

  // En cours ce mois-ci.
  { prenom: 'Romain', nom: 'Blanc', ville: 'Angers', adresse: '27 rue Saint-Julien, 49100 Angers', resp: 'bruno', origine: 'Site internet', cree: 25,
    devis: { n: 'DEV-2612-021', statut: 'ENVOYE', ttc: 384000, envoye: -5, relance: -1 } },
  { prenom: 'Lucie', nom: 'Henry', ville: 'Trélazé', adresse: '12 rue Ardoisière, 49800 Trélazé', resp: 'anais', origine: 'Téléphone', cree: 22,
    devis: { n: 'DEV-2612-023', statut: 'RELANCE', ttc: 159000, envoye: -11, relance: 2, nb: 1 } },
  { prenom: 'Victor', nom: 'Rousseau', ville: 'Beaucouzé', adresse: '8 allée des Chênes, 49070 Beaucouzé', resp: 'nicolas', origine: 'Agence', cree: 20,
    devis: { n: 'DEV-2612-025', statut: 'ENVOYE', ttc: 612000, envoye: -3, relance: 0 } },
  { prenom: 'Emma', nom: 'Vincent', ville: 'Angers', adresse: '3 rue des Lices, 49100 Angers', resp: 'anais', origine: 'Recommandation', cree: 18,
    devis: { n: 'DEV-2612-027', statut: 'SIGNE', ttc: 447000, envoye: -9, cloture: -2, pose: 28 } },
  { prenom: 'Bastien', nom: 'Muller', ville: 'Sainte-Gemmes-sur-Loire', adresse: '16 rue de la Loire, 49130 Sainte-Gemmes-sur-Loire', resp: 'bruno', origine: 'Salon', cree: 15,
    devis: { n: 'DEV-2612-029', statut: 'RELANCE', ttc: 275000, envoye: -13, relance: -2, nb: 2 } },

  // Nouveaux contacts et visites de la semaine (jamais aujourd'hui : la journée du script reste telle quelle).
  { prenom: 'Clara', nom: 'Lefèvre', ville: 'Angers', adresse: '24 rue Bressigny, 49100 Angers', resp: 'anais', origine: 'Site internet', cree: 2,
    visite: { j: 1, h: 10, famille: 'Fenêtre bois', quantite: 5 } },
  { prenom: 'Arthur', nom: 'Perrin', ville: 'Avrillé', adresse: '7 rue du Bois du Roy, 49240 Avrillé', resp: 'nicolas', origine: 'Téléphone', cree: 3,
    visite: { j: 1, h: 14, famille: 'Porte d’entrée', quantite: 1 } },
  { prenom: 'Zoé', nom: 'Gauthier', ville: 'Saint-Sylvain-d’Anjou', adresse: '19 rue de Verdun, 49480 Saint-Sylvain-d’Anjou', resp: 'bruno', origine: 'Recommandation', cree: 4,
    visite: { j: 2, h: 9, m: 30, famille: 'Baie aluminium', quantite: 2 } },
  { prenom: 'Paul', nom: 'Masson', ville: 'Angers', adresse: '33 rue Lionnaise, 49100 Angers', resp: 'anais', origine: 'Agence', cree: 5,
    visite: { j: 3, h: 15, famille: 'Volet roulant', quantite: 6 } },
  { prenom: 'Jade', nom: 'Dumas', ville: 'Bouchemaine', adresse: '4 promenade de la Maine, 49080 Bouchemaine', resp: 'nicolas', origine: 'Site internet', cree: 1 },
  { prenom: 'Noah', nom: 'Fontaine', ville: 'Angers', adresse: '10 rue Plantagenêt, 49100 Angers', resp: 'bruno', origine: 'Téléphone', cree: 0 },
]

/* ------------------------------------------------------------------ */
/* Chiffrage des devis de démo par le vrai moteur (relevé → fiche → devis) */
/* ------------------------------------------------------------------ */

type O = { ref: string; q: number; l: number; h: number }
const LOTS: O[][] = [
  [{ ref: 'PVC-FEN-CONF-04', q: 4, l: 125, h: 120 }],
  [{ ref: 'BOIS-FEN-CHENE-06', q: 3, l: 135, h: 100 }, { ref: 'BOIS-PORTE-MASSIF-07', q: 1, l: 90, h: 215 }],
  [{ ref: 'VR-SOLAIRE-BUB-08', q: 5, l: 120, h: 120 }],
  [{ ref: 'KL-BAIE-ALU-02', q: 1, l: 210, h: 215 }, { ref: 'KL-FEN-ALU-01', q: 2, l: 115, h: 100 }],
  [{ ref: 'PVC-PORTE-FEN-05', q: 2, l: 120, h: 215 }, { ref: 'PVC-OSCILLO-015', q: 2, l: 95, h: 80 }],
  [{ ref: 'KL-PORTE-ALU-03', q: 1, l: 90, h: 215 }, { ref: 'PVC-FEN-CONF-04', q: 2, l: 125, h: 120 }],
  [{ ref: 'BOIS-FEN-MELEZE-13', q: 6, l: 145, h: 110 }, { ref: 'VR-ELEC-SOMFY-09', q: 1, l: 210, h: 215 }],
  [{ ref: 'AGENC-DRESSING-10', q: 1, l: 250, h: 200 }, { ref: 'KL-BAIE-GALAND-14', q: 1, l: 150, h: 215 }],
]
/** Ouvrages imposés par le scénario (prix fournisseur à confirmer sur la baie grande dimension). */
const IMPOSES: Record<string, O[]> = {
  'DEV-2612-038': [{ ref: 'KL-BAIE-XL-16', q: 1, l: 238, h: 214 }, { ref: 'PVC-FEN-CONF-04', q: 2, l: 125, h: 120 }],
  'DEV-2612-037': [{ ref: 'KL-BAIE-XL-16', q: 1, l: 238, h: 214 }, { ref: 'KL-FEN-ALU-01', q: 3, l: 115, h: 100 }],
}
const NOTES = [
  'Maison années 70, menuiseries d’origine en simple vitrage. Client sensible à l’isolation phonique côté rue.',
  'Rénovation sur dormant existant. Appuis en bon état, prévoir habillage extérieur blanc.',
  'Accès par le jardin, stationnement facile devant la maison. Client présent le matin uniquement.',
  'Appartement au 2e avec ascenseur. Copropriété : couleur extérieure imposée (RAL 7016).',
]

/**
 * Donne à chaque devis de démo une vraie fiche de calcul : relevé confirmé, calcul et validation par le moteur,
 * puis rattachement de la fiche au devis existant (numéro, statut et dates conservés ; totaux = ceux du moteur).
 */
export async function chiffrerDevisDemo(prisma: PrismaClient): Promise<number> {
  const { actionFiche } = await import('../src/lib/fiche-service')
  const { CONTEXTE_VIDE } = await import('../src/lib/releve-service')
  const s = { userId: 'bruno', atelierId: ATELIER, role: 'ADMIN' as const }
  const devis = await prisma.devis.findMany({ where: { atelierId: ATELIER, ficheId: null }, orderBy: { numero: 'asc' } })
  let n = 0
  for (const [i, d] of devis.entries()) {
    const contact = await prisma.contact.findUniqueOrThrow({ where: { id: d.contactId } })
    // Durée réaliste de saisie avec l’outil : 18 à 34 min du début du relevé à la validation (contre 75 min à la main).
    const avant = new Date(d.creeLe.getTime() - (18 + (i * 7) % 17) * 60000)
    const r = await prisma.releve.create({ data: {
      atelierId: ATELIER, contactId: contact.id, auteurId: d.responsableId, statut: 'OUVRAGES_VALIDES', photos: [], notes: NOTES[i % NOTES.length],
      contexte: { ...CONTEXTE_VIDE, batiment: i % 4 === 3 ? 'Appartement' : 'Maison', intervention: i % 3 === 0 ? 'DEPOSE_TOTALE' : 'RENOVATION',
        etage: i % 4 === 3 ? 2 : 0, logementPlus2Ans: true, nbPoseurs: 2, trajet: { minutes: 15 + (i * 7) % 35, km: 8 + (i * 11) % 40 }, trajetCalcule: true, etape: 6 },
      creeLe: avant, majLe: avant,
    } })
    const lot = IMPOSES[d.numero] ?? LOTS[i % LOTS.length]
    for (const [k, o] of lot.entries()) {
      const g = await prisma.gamme.findFirstOrThrow({ where: { atelierId: ATELIER, ref: o.ref } })
      await prisma.ouvrage.create({ data: { releveId: r.id, ordre: k, gammeRef: o.ref, designation: g.designation, quantite: o.q, largeurCm: o.l, hauteurCm: o.h, confirme: true } })
    }
    await prisma.releve.update({ where: { id: r.id }, data: { majLe: avant } })
    await actionFiche(prisma, s, r.id, { action: 'calculer' }, d.creeLe)
    const f = await actionFiche(prisma, s, r.id, { action: 'valider' }, d.creeLe)
    const cree = await prisma.devis.findUniqueOrThrow({ where: { ficheId: f.id } })
    await prisma.demandePrix.deleteMany({ where: { devisId: cree.id } })
    await prisma.devis.delete({ where: { id: cree.id } })
    await prisma.devis.update({ where: { id: d.id }, data: {
      ficheId: f.id, totalHtCents: cree.totalHtCents, totalTtcCents: cree.totalTtcCents, tauxTvaPrincipal: cree.tauxTvaPrincipal,
    } })
    n++
  }
  return n
}

export async function seederEtendu(prisma: PrismaClient, aujourdHui: Date = new Date()): Promise<number> {
  const A = aujourdHui
  for (const [i, l] of LIGNES.entries()) {
    const c = await prisma.contact.create({ data: {
      atelierId: ATELIER, prenom: l.prenom, nom: l.nom, ville: l.ville, adresse: l.adresse, responsableId: l.resp, origine: l.origine,
      telephone: `01 99 00 01 ${String(i + 10).padStart(2, '0')}`, email: `${sansAccent(l.prenom)}.${sansAccent(l.nom)}@exemple.fr`, creeLe: jour(A, -l.cree),
    } })
    const d = l.devis
    if (d) {
      const taux = d.taux ?? 0.1
      await prisma.devis.create({ data: {
        atelierId: ATELIER, numero: d.n, contactId: c.id, responsableId: l.resp, statut: d.statut,
        totalTtcCents: d.ttc, totalHtCents: Math.round(d.ttc / (1 + taux)), tauxTvaPrincipal: taux,
        creeLe: jour(A, (d.envoye ?? -1) - 2, 16), envoyeLe: d.envoye !== undefined ? jour(A, d.envoye, 17) : null,
        prochaineRelance: d.relance !== undefined ? jour(A, d.relance, 8, 30) : null, nbRelances: d.nb ?? 0,
        clotureLe: d.cloture !== undefined ? jour(A, d.cloture, 11) : null, motifRefus: d.motif ?? null,
        poseLe: d.pose !== undefined ? jour(A, d.pose, 8) : null,
      } })
    }
    const v = l.visite
    if (v) {
      await prisma.visite.create({ data: {
        atelierId: ATELIER, contactId: c.id, debut: jour(A, v.j, v.h, v.m ?? 0), type: 'VISITE',
        titre: `Visite chantier — ${l.prenom} ${l.nom}`, famille: v.famille, quantite: v.quantite,
      } })
    }
  }
  return LIGNES.length
}
