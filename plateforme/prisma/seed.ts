import type { PrismaClient } from '../src/generated/prisma/client'
import referentiels from './data/referentiels.json'

const ATELIER = 'atelier-michel'

type Categorie = 'FENETRE' | 'PORTE_FENETRE' | 'BAIE' | 'PORTE_ENTREE' | 'VOLET' | 'AGENCEMENT'

function categorie(source: string, designation: string): Categorie {
  if (/porte-fen/i.test(designation)) return 'PORTE_FENETRE'
  if (/^Baies/i.test(source)) return 'BAIE'
  if (/^Portes d/i.test(source)) return 'PORTE_ENTREE'
  if (/^Volets/i.test(source)) return 'VOLET'
  if (/^Agencement/i.test(source)) return 'AGENCEMENT'
  return 'FENETRE'
}

const FAMILLE: Record<string, string> = {
  'Fenêtres PVC': 'Fenêtre PVC', 'Fenêtres Alu': 'Fenêtre alu', 'Fenêtres Bois': 'Fenêtre bois',
  'Baies Vitrées': 'Baie aluminium', "Portes d'entrée": "Porte d'entrée", 'Volets Roulants': 'Volet roulant',
  'Agencement sur mesure': 'Agencement',
}

/** Jour relatif à la date de démo, à l'heure donnée (heure locale). */
function jour(base: Date, decalage: number, h = 9, m = 0): Date {
  const d = new Date(base)
  d.setDate(d.getDate() + decalage)
  d.setHours(h, m, 0, 0)
  return d
}

export async function seeder(prisma: PrismaClient, aujourdHui: Date = new Date()): Promise<void> {
  // Remise à zéro (ordre indifférent : pas de clés étrangères).
  for (const m of ['cacheIa', 'transfert', 'demandePrix', 'appel', 'devis', 'fiche', 'ouvrage', 'releve', 'visite', 'contact',
    'regleTva', 'option', 'gamme', 'preferenceFournisseur', 'fournisseur', 'utilisateur', 'parametres', 'atelier'] as const) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (prisma as any)[m].deleteMany()
  }

  await prisma.atelier.create({ data: {
    id: ATELIER, raisonSociale: 'Les Ateliers Michel (démo)', adresse: 'ZI La Sablonnière, 49220 Le Lion-d’Angers',
    lonDepart: -0.7136, latDepart: 47.6267, siret: '000 000 000 00000 (fictif)', rcs: 'RCS Angers 000 000 000 (fictif)',
    tvaIntra: 'FR00 000000000 (fictif)', rge: 'Qualibat RGE n° 00000 (fictif)', assureurDecennale: 'Assureur Démo, police n° 0000 (fictif)',
    mediateur: 'Médiateur de la consommation (fictif)', email: 'contact@ateliers-michel.example', telephone: '02 00 00 00 00',
  } })

  await prisma.parametres.create({ data: {
    atelierId: ATELIER, tauxHoraireCents: 5500, heuresParJour: 7, poseursParDefaut: 2, seuilTrajetMin: 45, coutKmCents: 65,
    forfaitDeplacementPoseurJourCents: 1250, repasParHeureCents: 200, energiePct: 3.5, majAccesPct: 15, majCentrePct: 10,
    majDeposePct: 25, acomptePct: 30, validiteJours: 30, relanceJours: '3', equipementNacelleCents: 45000, equipementEchafaudageCents: 28000,
  } })

  await prisma.utilisateur.createMany({ data: [
    { id: 'bruno', atelierId: ATELIER, prenom: 'Bruno', nom: 'L.', role: 'ADMIN', description: 'Administrateur · toute l’équipe', email: 'bruno@ateliers-michel.example', telephone: '06 00 00 00 01' },
    { id: 'anais', atelierId: ATELIER, prenom: 'Anaïs', nom: 'R.', role: 'COMMERCIAL', description: 'Commerciale · portefeuille personnel', email: 'anais@ateliers-michel.example', telephone: '06 00 00 00 02' },
    { id: 'nicolas', atelierId: ATELIER, prenom: 'Nicolas', nom: 'B.', role: 'COMMERCIAL', description: 'Commercial · portefeuille personnel', email: 'nicolas@ateliers-michel.example', telephone: '06 00 00 00 03' },
  ] })

  // Fournisseurs : accords du kit + fabrication interne.
  const fournisseurs = new Map<string, string>()
  for (const a of referentiels.accords) {
    const f = await prisma.fournisseur.create({ data: {
      atelierId: ATELIER, nom: a.nom, accordActif: a.accordActif, remisePct: a.remisePct ?? 0,
      finAccord: a.finAccord ? new Date(`${a.finAccord}T23:59:59`) : null, note: a.note, email: `tarifs@${a.nom.split(/[ /]/)[0].toLowerCase()}.example`,
    } })
    fournisseurs.set(a.nom, f.id)
  }
  const interne = await prisma.fournisseur.create({ data: { atelierId: ATELIER, nom: 'Atelier Michel (Fabrication)', accordActif: false, remisePct: 0, note: 'Fabrication interne' } })
  fournisseurs.set('Atelier Michel (Fabrication)', interne.id)

  // Catalogue : grille du kit + une baie grande dimension K-Line (prix à confirmer).
  const gammes = [...referentiels.gammes, {
    ref: 'KL-BAIE-XL-16', categorieSource: 'Baies Vitrées', fournisseur: 'K-Line', designation: 'Baie aluminium 2 vantaux grande dimension BAI-2',
    largeurStdCm: 238, hauteurStdCm: 214, prixAchatHt: 1640, coefMarge: 1.5, tempsPoseH: 5.5, tauxHoraireHt: 55, coefThermique: 1.4, source: 'Tarif K-Line 2025 p.81',
  }]
  for (const g of gammes) {
    const cat = categorie(g.categorieSource, g.designation)
    const surface = (g.largeurStdCm * g.hauteurStdCm) / 10000
    await prisma.gamme.create({ data: {
      atelierId: ATELIER, ref: g.ref, categorie: cat, famille: cat === 'PORTE_FENETRE' ? 'Porte-fenêtre PVC' : (FAMILLE[g.categorieSource] ?? g.categorieSource),
      designation: g.designation, fournisseurId: fournisseurs.get(g.fournisseur)!,
      prixAchatM2Cents: Math.round((g.prixAchatHt! * 100) / surface), prixAchatMinCents: Math.round(g.prixAchatHt! * 50),
      coefMarge: g.coefMarge!, tempsPoseH: g.tempsPoseH!, tauxHoraireCents: g.tauxHoraireHt && g.tauxHoraireHt !== 55 ? Math.round(g.tauxHoraireHt * 100) : null,
      uw: cat === 'VOLET' || cat === 'AGENCEMENT' ? null : g.coefThermique, deltaR: cat === 'VOLET' ? g.coefThermique : null,
      sw: cat === 'FENETRE' || cat === 'PORTE_FENETRE' ? 0.4 : cat === 'BAIE' ? 0.45 : null,
      largeurStdCm: g.largeurStdCm, hauteurStdCm: g.hauteurStdCm, prixAConfirmer: g.ref.startsWith('KL-BAIE'), source: g.source ?? '',
    } })
  }

  const pref = (famille: string, noms: string[]) => noms.map((n, i) => ({ atelierId: ATELIER, famille, fournisseurId: fournisseurs.get(n)!, rang: i + 1 }))
  await prisma.preferenceFournisseur.createMany({ data: [
    ...pref('Fenêtre PVC', ['Deceuninck', 'Millet Portes & Fenêtres']),
    ...pref('Baie aluminium', ['K-Line', 'Millet Portes & Fenêtres']),
    ...pref('Porte-fenêtre PVC', ['Deceuninck', 'Millet Portes & Fenêtres', 'K-Line']),
    ...pref('Volet roulant', ['Bubendorff', 'Somfy / Bubendorff']),
  ] })

  const TOUT = 'FENETRE,PORTE_FENETRE,BAIE'
  await prisma.option.createMany({ data: [
    { atelierId: ATELIER, type: 'Vitrage', libelle: 'Vitrage feuilleté 44.2', supplementCents: 8500, compatible: TOUT },
    { atelierId: ATELIER, type: 'Vitrage', libelle: 'Vitrage phonique', supplementCents: 6000, compatible: TOUT },
    { atelierId: ATELIER, type: 'Couleur', libelle: 'RAL 7016 deux faces', supplementCents: 12000, compatible: `${TOUT},PORTE_ENTREE,VOLET` },
    { atelierId: ATELIER, type: 'Couleur', libelle: 'Chêne doré', supplementCents: 9500, compatible: 'FENETRE,PORTE_FENETRE' },
    { atelierId: ATELIER, type: 'Ouverture', libelle: 'Oscillo-battant', supplementCents: 4500, compatible: 'FENETRE,PORTE_FENETRE' },
    { atelierId: ATELIER, type: 'Motorisation', libelle: 'Moteur radio io', supplementCents: 29000, compatible: 'VOLET,BAIE' },
    { atelierId: ATELIER, type: 'Accessoire', libelle: 'Poignée sécurité', supplementCents: 3500, compatible: `${TOUT},PORTE_ENTREE` },
  ] })

  await prisma.regleTva.createMany({ data: referentiels.regles.map((r) => ({ atelierId: ATELIER, ...r })) })

  // Contacts et dossiers de la maquette (5 Bruno, 5 Anaïs, 4 Nicolas).
  const A = aujourdHui
  const contacts: { cle: string; prenom: string; nom: string; ville: string; adresse: string; resp: string; tel: string }[] = [
    { cle: 'dupont', prenom: 'Marine', nom: 'Dupont', ville: 'Angers', adresse: '12 rue Plantagenêt, 49100 Angers', resp: 'anais', tel: '01 99 00 00 10' },
    { cle: 'bernard', prenom: 'Lucas', nom: 'Bernard', ville: 'Saumur', adresse: '4 quai Mayaud, 49400 Saumur', resp: 'nicolas', tel: '01 99 00 00 11' },
    { cle: 'martin', prenom: 'Claire', nom: 'Martin', ville: 'Angers', adresse: '27 boulevard Foch, 49100 Angers', resp: 'anais', tel: '01 99 00 00 12' },
    { cle: 'gaudin', prenom: 'Pierre', nom: 'Gaudin', ville: 'Avrillé', adresse: '8 avenue Pierre Mendès France, 49240 Avrillé', resp: 'anais', tel: '01 99 00 00 13' },
    { cle: 'rouxel', prenom: 'Ana', nom: 'Rouxel', ville: 'Angers', adresse: '3 rue Lenepveu, 49100 Angers', resp: 'nicolas', tel: '01 99 00 00 14' },
    { cle: 'colin', prenom: 'Jules', nom: 'Colin', ville: 'Bouchemaine', adresse: '15 rue du Port, 49080 Bouchemaine', resp: 'nicolas', tel: '01 99 00 00 15' },
    { cle: 'marchand', prenom: 'Sophie', nom: 'Marchand', ville: 'Angers', adresse: '41 rue Saint-Aubin, 49100 Angers', resp: 'bruno', tel: '01 99 00 00 16' },
    { cle: 'david', prenom: 'Rémi', nom: 'David', ville: 'Avrillé', adresse: '2 rue de la Garenne, 49240 Avrillé', resp: 'bruno', tel: '01 99 00 00 17' },
    { cle: 'petit', prenom: 'Éva', nom: 'Petit', ville: 'Trélazé', adresse: '6 rue Jean Jaurès, 49800 Trélazé', resp: 'anais', tel: '01 99 00 00 18' },
    { cle: 'pasquier', prenom: 'Luc', nom: 'Pasquier', ville: 'Angers', adresse: '18 rue Bressigny, 49100 Angers', resp: 'bruno', tel: '01 99 00 00 19' },
    { cle: 'leroy', prenom: 'Marie', nom: 'Leroy', ville: 'Avrillé', adresse: '9 allée des Tilleuls, 49240 Avrillé', resp: 'anais', tel: '01 99 00 00 20' },
    { cle: 'robin', prenom: 'Alex', nom: 'Robin', ville: 'Beaucouzé', adresse: '22 rue de la Chesnaie, 49070 Beaucouzé', resp: 'nicolas', tel: '01 99 00 00 21' },
    { cle: 'richard', prenom: 'Inès', nom: 'Richard', ville: 'Angers', adresse: '5 place du Ralliement, 49100 Angers', resp: 'bruno', tel: '01 99 00 00 22' },
    { cle: 'simon', prenom: 'Léa', nom: 'Simon', ville: 'Angers', adresse: '30 boulevard Carnot, 49100 Angers', resp: 'bruno', tel: '01 99 00 00 23' },
  ]
  const ids: Record<string, string> = {}
  const ORIGINES = ['Site internet', 'Téléphone', 'Recommandation', 'Salon', 'Agence']
  for (const [i, c] of contacts.entries()) {
    const r = await prisma.contact.create({ data: {
      atelierId: ATELIER, prenom: c.prenom, nom: c.nom, telephone: c.tel, ville: c.ville, adresse: c.adresse, responsableId: c.resp, origine: ORIGINES[i % 5],
      email: `${c.prenom.toLowerCase().normalize('NFD').replace(/[^a-z]/g, '')}.${c.nom.toLowerCase()}@exemple.fr`, creeLe: jour(A, -30),
    } })
    ids[c.cle] = r.id
  }

  const ht = (ttc: number, taux = 0.1) => Math.round(ttc / (1 + taux))
  const devis: { cle: string; n: string; statut: string; ttc: number; taux?: number; envoye?: number; relance?: number; nb?: number; cloture?: number }[] = [
    { cle: 'dupont', n: '038', statut: 'ENVOYE', ttc: 231273, taux: 0.055, envoye: -6, relance: -3 },
    { cle: 'bernard', n: '037', statut: 'SIGNE', ttc: 428000, envoye: -14, cloture: -8 },
    { cle: 'martin', n: '036', statut: 'RELANCE', ttc: 346000, envoye: -10, relance: -4, nb: 1 },
    { cle: 'gaudin', n: '035', statut: 'SIGNE', ttc: 519000, envoye: -18, cloture: -9 },
    { cle: 'rouxel', n: '034', statut: 'ENVOYE', ttc: 248000, envoye: -2, relance: 1 },
    { cle: 'colin', n: '033', statut: 'REFUSE', ttc: 263000, envoye: -20, cloture: -12 },
    { cle: 'marchand', n: '032', statut: 'RELANCE', ttc: 321000, envoye: -12, relance: -6, nb: 1 },
    { cle: 'david', n: '031', statut: 'SIGNE', ttc: 512000, envoye: -22, cloture: -11 },
    { cle: 'petit', n: '030', statut: 'EXPIRE', ttc: 216000, envoye: -45, cloture: -15 },
  ]
  const devisIds: Record<string, string> = {}
  for (const d of devis) {
    const c = contacts.find((x) => x.cle === d.cle)!
    const r = await prisma.devis.create({ data: {
      atelierId: ATELIER, numero: `DEV-2612-${d.n}`, contactId: ids[d.cle], responsableId: c.resp, statut: d.statut,
      totalTtcCents: d.ttc, totalHtCents: ht(d.ttc, d.taux), tauxTvaPrincipal: d.taux ?? 0.1, creeLe: jour(A, (d.envoye ?? 0) - 1),
      envoyeLe: d.envoye !== undefined ? jour(A, d.envoye, 17) : null,
      prochaineRelance: d.relance !== undefined ? jour(A, d.relance, 8, 30) : null, nbRelances: d.nb ?? 0,
      clotureLe: d.cloture !== undefined ? jour(A, d.cloture, 11) : null, motifRefus: d.statut === 'REFUSE' ? 'Prix' : null,
    } })
    devisIds[d.cle] = r.id
  }
  await prisma.appel.createMany({ data: [
    { devisId: devisIds.martin, date: jour(A, -2, 10), resultat: 'PAS_DE_REPONSE', note: 'Messagerie', auteurId: 'anais' },
    { devisId: devisIds.marchand, date: jour(A, -2, 14), resultat: 'RELANCE', note: 'Hésite sur la couleur', auteurId: 'bruno' },
  ] })

  const kline = fournisseurs.get('K-Line')!
  await prisma.demandePrix.createMany({ data: [
    { atelierId: ATELIER, devisId: devisIds.dupont, fournisseurId: kline, gammeRef: 'KL-BAIE-XL-16', designation: 'Baie aluminium · BAI-2-2380×2140', demandeLe: jour(A, -6), delaiJours: 3, statut: 'ATTENTE' },
    { atelierId: ATELIER, devisId: devisIds.bernard, fournisseurId: kline, gammeRef: 'KL-BAIE-XL-16', designation: 'Baie aluminium · BAI-2-2380×2140', demandeLe: jour(A, -8), delaiJours: 3, statut: 'ATTENTE' },
  ] })

  await prisma.visite.createMany({ data: [
    { atelierId: ATELIER, contactId: ids.dupont, debut: jour(A, -3, 8, 30), type: 'RAPPEL', titre: 'Rappel · Marine Dupont' },
    { atelierId: ATELIER, contactId: ids.robin, debut: jour(A, -1, 14, 30), type: 'VISITE', titre: 'Visite chantier — Alex Robin', famille: 'Porte-fenêtre PVC', quantite: 2 },
    { atelierId: ATELIER, contactId: ids.pasquier, debut: jour(A, 0, 9, 30), type: 'VISITE', titre: 'Visite chantier — Luc Pasquier · 4 × Fenêtre PVC', famille: 'Fenêtre PVC', quantite: 4 },
    { atelierId: ATELIER, contactId: ids.leroy, debut: jour(A, 0, 11), type: 'VISITE', titre: 'Visite chantier — Marie Leroy', famille: 'Baie aluminium', quantite: 1 },
    { atelierId: ATELIER, contactId: ids.richard, debut: jour(A, 0, 16), type: 'VISITE', titre: 'Visite chantier — Inès Richard', famille: 'Volet roulant', quantite: 3 },
    { atelierId: ATELIER, contactId: ids.rouxel, debut: jour(A, 1, 8, 30), type: 'RAPPEL', titre: 'Rappel · Ana Rouxel' },
  ] })

  // Alex Robin : relevé effectué, devis à préparer.
  await prisma.releve.create({ data: {
    atelierId: ATELIER, contactId: ids.robin, auteurId: 'nicolas', statut: 'BROUILLON', photos: [],
    notes: 'Maison 1985, RDC. Remplacer 2 fenêtres PVC 2 vantaux 125x120 cuisine et séjour, rénovation sur dormant existant.',
    contexte: { intervention: 'RENOVATION', etage: 0, sansAscenseur: false, hyperCentre: false, logementPlus2Ans: true, equipement: 'aucun', nbPoseurs: 2 },
    creeLe: jour(A, -1, 15),
  } })
}

/** Jeu de démo complet : base, contacts élargis, devis chiffrés par le moteur, mots de passe. */
export async function chargerDemo(prisma: PrismaClient, motDePasse: string | undefined, complet = true): Promise<void> {
  await seeder(prisma, new Date())
  if (complet) {
    const { seederEtendu, chiffrerDevisDemo } = await import('./seed-etendu')
    const n = await seederEtendu(prisma, new Date())
    console.log(`${n} contacts supplémentaires.`)
    console.log(`${await chiffrerDevisDemo(prisma)} devis chiffrés par le moteur.`)
  }
  // Mots de passe des comptes : lus dans l'environnement (jamais dans le code).
  if (motDePasse) {
    const { definirMotDePasse } = await import('../src/lib/auth')
    for (const u of await prisma.utilisateur.findMany()) await definirMotDePasse(prisma, u.id, motDePasse)
    console.log('Mots de passe des comptes définis (DEMO_MOT_DE_PASSE).')
  } else {
    console.warn('DEMO_MOT_DE_PASSE absent : aucun compte ne pourra se connecter.')
  }
}

async function main() {
  const { creerClient, configBase } = await import('../src/lib/db')
  const { config } = await import('dotenv')
  config({ path: '.env.local', quiet: true })
  const prisma = creerClient(configBase(process.env))
  await chargerDemo(prisma, process.env.DEMO_MOT_DE_PASSE, !process.argv.includes('--base'))
  await prisma.$disconnect()
  console.log('Données de démo chargées.')
}

if (process.argv[1]?.replace(/\\/g, '/').endsWith('prisma/seed.ts')) {
  main().catch((e) => { console.error(e); process.exit(1) })
}
