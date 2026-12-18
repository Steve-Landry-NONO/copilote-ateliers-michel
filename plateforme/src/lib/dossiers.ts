/* Dossiers (V9) : pipeline à 9 étapes, prochaine action, responsable actuel, Ma journée, recherche et brief du matin.
   Reprend les fonctions `phase`, `actionFor`, `ownership`, `priceTag`, `list`, `home`, `stats`, `results`, `brief`, `reminders7` de la maquette,
   calculées ici côté serveur (montants en centimes, jamais recalculés par le navigateur). */
import type { PrismaClient } from '@/generated/prisma/client'
import { ErreurMetier, responsablesVisibles } from './acces'
import type { Session } from './session-jeton'

export type EtapeCle =
  | 'NOUVEAU_CONTACT' | 'RDV_PLANIFIE' | 'RELEVE_EFFECTUE' | 'EN_PREPARATION' | 'DEVIS_ENVOYE' | 'RELANCE' | 'SIGNE' | 'REFUSE' | 'EXPIRE'
export type FiltreDossiers = 'tous' | 'a_relancer' | 'prix_a_confirmer' | 'signes' | 'en_cours' | 'brouillons'

/** `phases` de la maquette et leurs couleurs `[3,1,1,5,1,1,2,3,3]`. */
export const ETAPES: { cle: EtapeCle; libelle: string; couleur: number }[] = [
  { cle: 'NOUVEAU_CONTACT', libelle: 'Nouveau contact', couleur: 3 },
  { cle: 'RDV_PLANIFIE', libelle: 'RDV planifié', couleur: 1 },
  { cle: 'RELEVE_EFFECTUE', libelle: 'Relevé effectué', couleur: 1 },
  { cle: 'EN_PREPARATION', libelle: 'En préparation', couleur: 5 },
  { cle: 'DEVIS_ENVOYE', libelle: 'Devis envoyé', couleur: 1 },
  { cle: 'RELANCE', libelle: 'Relancé', couleur: 1 },
  { cle: 'SIGNE', libelle: 'Signé', couleur: 2 },
  { cle: 'REFUSE', libelle: 'Refusé', couleur: 3 },
  { cle: 'EXPIRE', libelle: 'Expiré', couleur: 3 },
]

export const FILTRES: { cle: FiltreDossiers; libelle: string }[] = [
  { cle: 'tous', libelle: 'Tous' }, { cle: 'a_relancer', libelle: 'À relancer' }, { cle: 'prix_a_confirmer', libelle: 'Prix à confirmer' },
  { cle: 'signes', libelle: 'Signés' }, { cle: 'en_cours', libelle: 'En cours' }, { cle: 'brouillons', libelle: 'Brouillons' },
]

/** `ownership(d)` : titulaire, ou remplaçant pendant un transfert en cours. */
export interface Responsabilite {
  titulaireId: string
  titulaire: string
  actuelId: string
  actuel: string
  remplacement: boolean
  /** Lendemain de la fin du remplacement. */
  retourLe?: Date
}

export interface VisiteDossier { id: string; debut: Date; famille: string | null; quantite: number | null }

export interface Dossier {
  contactId: string
  nom: string
  ville: string
  telephone: string
  /** Le contact a un devis (sinon c'est une « visite » de la maquette : clic → fiche visite). */
  aDevis: boolean
  devisId?: string
  numero?: string
  statutDevis?: string
  version?: number
  totalTtcCents?: number
  totalHtCents?: number
  etape: EtapeCle
  etapeIndex: number
  etapeLibelle: string
  etapeCouleur: number
  responsabilite: Responsabilite
  /** `priceTag(d)` */
  prix?: { texte: string; c: number }
  /** `wait(d)` : prix fournisseur en attente. */
  prixEnAttente: boolean
  /** `due(d)` : relance arrivée à échéance. */
  aRelancer: boolean
  /** `active(d)` : envoyé ou relancé. */
  enCours: boolean
  /** `d.sent` */
  envoye: boolean
  /** `d.task` : version révisée à envoyer. */
  revisionAEnvoyer: boolean
  /** `actionFor(d)` */
  prochaineAction: string
  /** Visite utile au dossier : prochaine visite (RDV planifié) ou dernière visite passée. */
  visite?: VisiteDossier
  releveId?: string
  releveLe?: Date
}

export interface Options { responsable?: string; filtre?: FiltreDossiers; aujourdHui?: Date }

const JOUR = 86400000
const debutJour = (d: Date) => { const f = new Date(d); f.setHours(0, 0, 0, 0); return f }
const finJour = (d: Date) => { const f = new Date(d); f.setHours(23, 59, 59, 999); return f }
/** `fr(s)` de la maquette : JJ/MM/AAAA. */
const fr = (d: Date) => d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' })
const hm = (d: Date) => d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
/** `age(s)` : jours calendaires écoulés depuis `d`. */
const age = (aujourdHui: Date, d: Date) => Math.round((debutJour(aujourdHui).getTime() - debutJour(d).getTime()) / JOUR)
const sansAccent = (x: string) => x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')

function idsContacts(t: { contactIds: string | null }): string[] | null {
  if (!t.contactIds?.trim()) return null
  try {
    const v = JSON.parse(t.contactIds)
    if (Array.isArray(v)) return v.map(String)
  } catch { /* liste séparée par des virgules */ }
  return t.contactIds.split(',').map((x) => x.trim()).filter(Boolean)
}

/** Tous les dossiers visibles (contrôle d'accès + portée « Responsable actuel » de Bruno), non filtrés par onglet. */
async function charger(db: PrismaClient, s: Session, o: Options): Promise<Dossier[]> {
  const aujourdHui = o.aujourdHui ?? new Date()
  const debut = debutJour(aujourdHui)
  const visibles = await responsablesVisibles(db, s, aujourdHui)
  const contacts = await db.contact.findMany({
    where: { atelierId: s.atelierId, sansSuite: false, ...(visibles === 'tous' ? {} : { responsableId: { in: visibles } }) },
    orderBy: { creeLe: 'desc' },
  })
  const ids = contacts.map((c) => c.id)
  const [devis, releves, visites, users, transferts] = await Promise.all([
    db.devis.findMany({ where: { atelierId: s.atelierId, contactId: { in: ids } }, orderBy: [{ creeLe: 'desc' }, { version: 'desc' }] }),
    db.releve.findMany({ where: { atelierId: s.atelierId, contactId: { in: ids } }, orderBy: { creeLe: 'desc' } }),
    db.visite.findMany({ where: { atelierId: s.atelierId, contactId: { in: ids }, type: 'VISITE' }, orderBy: { debut: 'asc' } }),
    db.utilisateur.findMany({ where: { atelierId: s.atelierId } }),
    db.transfert.findMany({ where: { atelierId: s.atelierId, debut: { lte: aujourdHui }, fin: { gte: aujourdHui }, interrompuLe: null, definitif: false } }),
  ])
  const demandes = await db.demandePrix.findMany({ where: { atelierId: s.atelierId, devisId: { in: devis.map((d) => d.id) } } })
  const prenom = new Map(users.map((u) => [u.id, u.prenom]))

  const responsabilite = (contactId: string, titulaireId: string): Responsabilite => {
    const t = transferts.find((x) => x.deUserId === titulaireId && (idsContacts(x)?.includes(contactId) ?? true))
    const titulaire = prenom.get(titulaireId) ?? titulaireId
    if (!t) return { titulaireId, titulaire, actuelId: titulaireId, actuel: titulaire, remplacement: false }
    return {
      titulaireId, titulaire, actuelId: t.versUserId, actuel: prenom.get(t.versUserId) ?? t.versUserId, remplacement: true,
      retourLe: new Date(debutJour(t.fin).getTime() + JOUR),
    }
  }

  const dossiers = contacts.map((c): Dossier => {
    const d = devis.find((x) => x.contactId === c.id)
    const r = releves.find((x) => x.contactId === c.id)
    const vs = visites.filter((x) => x.contactId === c.id)
    const aVenir = vs.find((x) => x.debut >= debut)
    const passee = vs.filter((x) => x.debut < debut).at(-1)
    const resp = responsabilite(c.id, c.responsableId)
    const base = { contactId: c.id, nom: `${c.prenom} ${c.nom}`, ville: c.ville, telephone: c.telephone, responsabilite: resp, releveId: r?.id, releveLe: r?.creeLe }
    const avecEtape = (etape: EtapeCle) => {
      const i = ETAPES.findIndex((e) => e.cle === etape)
      return { etape, etapeIndex: i, etapeLibelle: ETAPES[i].libelle, etapeCouleur: ETAPES[i].couleur }
    }

    if (!d) {
      // Contact sans devis (« visite » de la maquette) : actionFor(v) = ['Planifier la visite', 'Faire le relevé · …', 'Préparer le devis'][phase].
      const etape: EtapeCle = r ? 'RELEVE_EFFECTUE' : aVenir ? 'RDV_PLANIFIE' : passee ? 'RELEVE_EFFECTUE' : 'NOUVEAU_CONTACT'
      const v = etape === 'RDV_PLANIFIE' ? aVenir : passee
      const prochaineAction = etape === 'NOUVEAU_CONTACT' ? 'Planifier la visite'
        : etape === 'RDV_PLANIFIE' ? `Faire le relevé · ${fr(aVenir!.debut)} à ${hm(aVenir!.debut)}` : 'Préparer le devis'
      return {
        ...base, ...avecEtape(etape), aDevis: false, prixEnAttente: false, aRelancer: false, enCours: false, envoye: false, revisionAEnvoyer: false, prochaineAction,
        visite: v ? { id: v.id, debut: v.debut, famille: v.famille, quantite: v.quantite } : undefined,
      }
    }

    const dp = demandes.filter((x) => x.devisId === d.id)
    const attente = dp.filter((x) => x.statut === 'ATTENTE')
    const confirmees = dp.filter((x) => x.statut === 'CONFIRME')
    const prixEnAttente = attente.length > 0
    const depuis = attente.length ? new Date(Math.min(...attente.map((x) => x.demandeLe.getTime()))) : null
    // priceTag : la maquette ajoute l'écart en euros et en % ; notre base ne garde pas le prix estimé initial, on n'affiche que l'étiquette.
    const prix = depuis ? { texte: `Prix fournisseur attendu · ${age(aujourdHui, depuis)} j`, c: 0 }
      : confirmees.length ? (d.version > 1 ? { texte: 'Révisé', c: 1 } : { texte: 'Confirmé', c: 2 }) : undefined
    const etape: EtapeCle = ({ ENVOYE: 'DEVIS_ENVOYE', RELANCE: 'RELANCE', SIGNE: 'SIGNE', REFUSE: 'REFUSE', EXPIRE: 'EXPIRE' } as Record<string, EtapeCle>)[d.statut] ?? 'EN_PREPARATION'
    const enCours = etape === 'DEVIS_ENVOYE' || etape === 'RELANCE'
    const aRelancer = enCours && !!d.prochaineRelance && d.prochaineRelance <= finJour(aujourdHui)
    const revisionAEnvoyer = etape === 'EN_PREPARATION' && d.version > 1
    let prochaineAction: string
    if (d.poseLe) prochaineAction = `Pose le ${fr(d.poseLe)}`
    else if (revisionAEnvoyer) prochaineAction = `Envoyer la révision v${d.version}`
    else if (prixEnAttente && etape === 'SIGNE') prochaineAction = 'Confirmer le prix avant commande'
    else if (enCours) {
      prochaineAction = (aRelancer ? 'Appeler aujourd’hui' : d.prochaineRelance ? `Appeler le ${fr(d.prochaineRelance)}` : 'Suivre le client')
        + (prixEnAttente ? ' · Relancer le fournisseur' : '')
    } else {
      prochaineAction = ({ SIGNE: 'Préparer la commande', REFUSE: 'Dossier clôturé', EXPIRE: 'Revoir avec le client' } as Record<string, string>)[etape]
        ?? (prixEnAttente ? 'Obtenir le prix fournisseur' : 'Envoyer le devis')
    }
    return {
      ...base, ...avecEtape(etape), aDevis: true, devisId: d.id, numero: d.numero, statutDevis: d.statut, version: d.version,
      totalTtcCents: d.totalTtcCents, totalHtCents: d.totalHtCents, prix, prixEnAttente, aRelancer, enCours, envoye: !!d.envoyeLe,
      revisionAEnvoyer, prochaineAction,
      visite: passee ? { id: passee.id, debut: passee.debut, famille: passee.famille, quantite: passee.quantite } : undefined,
    }
  })

  // Portée : un commercial ne voit que les dossiers dont il est responsable actuel (`mine`) ; Bruno peut choisir un responsable.
  const admin = s.role === 'ADMIN'
  const cible = admin && o.responsable && o.responsable !== 'tous' ? (o.responsable === 'moi' ? s.userId : o.responsable) : null
  const visiblesPortee = dossiers.filter((d) => (admin ? !cible || d.responsabilite.actuelId === cible : d.responsabilite.actuelId === s.userId))

  // Ordre de la maquette : dossiers avec devis (plus récent d'abord), puis contacts sans devis (par heure de visite).
  const avec = visiblesPortee.filter((d) => d.aDevis).sort((a, b) => b.numero!.localeCompare(a.numero!))
  const sans = visiblesPortee.filter((d) => !d.aDevis).sort((a, b) => {
    if (a.visite && b.visite) return a.visite.debut.getTime() - b.visite.debut.getTime()
    return a.visite ? -1 : b.visite ? 1 : 0
  })
  return [...avec, ...sans]
}

/** Filtres des onglets : `[()=>true, due, wait, s===3, active, s===6]`. */
export function filtrer(dossiers: Dossier[], filtre: FiltreDossiers = 'tous'): Dossier[] {
  switch (filtre) {
    case 'a_relancer': return dossiers.filter((d) => d.aRelancer)
    case 'prix_a_confirmer': return dossiers.filter((d) => d.prixEnAttente)
    case 'signes': return dossiers.filter((d) => d.etape === 'SIGNE')
    case 'en_cours': return dossiers.filter((d) => d.enCours)
    case 'brouillons': return dossiers.filter((d) => d.etape === 'EN_PREPARATION')
    default: return dossiers
  }
}

export async function listerDossiers(db: PrismaClient, s: Session, o: Options = {}): Promise<Dossier[]> {
  return filtrer(await charger(db, s, o), o.filtre)
}

export interface Indicateurs { envoyes: number; signes: number; signeHtCents: number; attenteHtCents: number }

/** `stats(ds)` */
export function calculerIndicateurs(ds: Dossier[]): Indicateurs {
  const somme = (l: Dossier[]) => l.reduce((t, d) => t + (d.totalHtCents ?? 0), 0)
  const signes = ds.filter((d) => d.etape === 'SIGNE')
  return { envoyes: ds.filter((d) => d.envoye).length, signes: signes.length, signeHtCents: somme(signes), attenteHtCents: somme(ds.filter((d) => d.enCours)) }
}

export async function indicateurs(db: PrismaClient, s: Session, o: Options = {}): Promise<Indicateurs> {
  return calculerIndicateurs(await charger(db, s, o))
}

export interface ProchaineVisite { dossier: Dossier; visite: VisiteDossier; heure: string }

/** `visits.filter(onAgenda).sort(byTime)[0]` : première visite du jour d'un contact encore au stade « RDV planifié ». */
function premiereVisite(ds: Dossier[], aujourdHui: Date): ProchaineVisite | null {
  const fin = finJour(aujourdHui)
  const d = ds.filter((x) => x.etape === 'RDV_PLANIFIE' && x.visite && x.visite.debut <= fin)
    .sort((a, b) => a.visite!.debut.getTime() - b.visite!.debut.getTime())[0]
  return d ? { dossier: d, visite: d.visite!, heure: hm(d.visite!.debut) } : null
}

export async function prochaineVisite(db: PrismaClient, s: Session, o: Options = {}): Promise<ProchaineVisite | null> {
  return premiereVisite(await charger(db, s, o), o.aujourdHui ?? new Date())
}

export interface ATraiter {
  /** Première ligne : commande bloquée, révision à envoyer, ou prochaine visite. */
  premier: { titre: string; detail: string; contactId?: string; aDevis: boolean; chaud: boolean }
  appels: number
  prix: number
}

export interface Journee { prochaine: ProchaineVisite | null; aTraiter: ATraiter; indicateurs: Indicateurs; dossiers: Dossier[] }

/** Données de « Ma journée » (`home(ds, n, k)`). */
export async function journee(db: PrismaClient, s: Session, o: Options = {}): Promise<Journee> {
  const ds = await charger(db, s, o)
  const prochaine = premiereVisite(ds, o.aujourdHui ?? new Date())
  const urgent = ds.find((d) => d.prixEnAttente && d.etape === 'SIGNE')
  const rev = ds.find((d) => d.revisionAEnvoyer)
  const premier: ATraiter['premier'] = urgent ? { titre: 'Commande bloquée', detail: `${urgent.nom} · signé, prix en attente`, contactId: urgent.contactId, aDevis: true, chaud: true }
    : rev ? { titre: 'Révision à envoyer', detail: rev.nom, contactId: rev.contactId, aDevis: true, chaud: false }
      : { titre: 'Prochaine visite', detail: prochaine ? `${prochaine.dossier.nom} · ${prochaine.dossier.ville}` : 'Aucune visite', aDevis: false, chaud: false }
  return {
    prochaine,
    aTraiter: { premier, appels: ds.filter((d) => d.aRelancer).length, prix: ds.filter((d) => d.prixEnAttente).length },
    indicateurs: calculerIndicateurs(ds),
    dossiers: filtrer(ds, o.filtre),
  }
}

export interface ResultatRecherche {
  type: 'client' | 'devis'
  libelle: string
  detail: string
  contactId: string
  /** Lien vers la page dossier (ancien écran). */
  href: string
}

/** Texte de `ownership` (sans balisage). */
const texteResponsable = (r: Responsabilite) => (r.remplacement ? `${r.actuel} · remplacement` : r.titulaire)

/** `results()` : nom + ville + numéro ; sans saisie, tous les dossiers visibles. */
export async function rechercher(db: PrismaClient, s: Session, q: string, aujourdHui: Date = new Date()): Promise<ResultatRecherche[]> {
  const t = sansAccent(q.trim())
  const ds = await charger(db, s, { aujourdHui })
  return ds.filter((d) => sansAccent(`${d.nom} ${d.ville} ${d.numero ?? ''}`).includes(t))
    .map((d) => d.aDevis
      ? { type: 'devis' as const, libelle: d.nom, detail: `${d.numero} · ${d.ville}`, contactId: d.contactId, href: `/dossiers/${d.contactId}` }
      : { type: 'client' as const, libelle: d.nom, detail: `${texteResponsable(d.responsabilite)} · ${d.etapeLibelle}`, contactId: d.contactId, href: `/dossiers/${d.contactId}` })
}

export interface ElementBrief { contactId: string; nom: string; detail: string; pastille?: { texte: string; c: number } }
export interface SectionBrief { titre: string; sousTitre?: string; elements: ElementBrief[]; vide?: string }

/** `brief()` + `reminders7()` */
export async function briefDuMatin(db: PrismaClient, s: Session, aujourdHui: Date = new Date()): Promise<SectionBrief[]> {
  const ds = await charger(db, s, { aujourdHui })
  const simple = (d: Dossier): ElementBrief => ({ contactId: d.contactId, nom: d.nom, detail: `${d.numero} · ${d.ville}` })
  const visites: ElementBrief[] = []
  for (const d of ds) {
    if (d.aDevis || d.etape === 'NOUVEAU_CONTACT') continue
    const quand = d.visite?.debut ?? d.releveLe ?? aujourdHui
    const n = age(aujourdHui, quand)
    if (n < 0 || n >= 7) continue
    visites.push({ contactId: d.contactId, nom: d.nom, detail: d.prochaineAction, pastille: { texte: n ? `Depuis ${n} j` : 'Aujourd’hui', c: n >= 3 ? 4 : 3 } })
  }
  const sections: SectionBrief[] = [{
    titre: 'Visites sans devis envoyé', sousTitre: 'Visites des 7 derniers jours', vide: 'Rien d’autre aujourd’hui.',
    elements: [...visites, ...ds.filter((d) => d.etape === 'EN_PREPARATION').map(simple)],
  }]
  const autres: [(d: Dossier) => boolean, string][] = [
    [(d) => d.etape === 'SIGNE' && d.prixEnAttente, 'Signature reçue · commande bloquée'],
    [(d) => d.aRelancer, 'Clients à appeler'],
    [(d) => d.prixEnAttente, 'Confirmations fournisseur en attente'],
    [(d) => d.revisionAEnvoyer, 'Versions révisées à envoyer'],
  ]
  for (const [fn, titre] of autres) {
    const l = ds.filter(fn)
    if (l.length) sections.push({ titre, elements: l.map(simple) })
  }
  return sections
}

/** Historique complet d'un dossier (contrôle d'accès inclus). */
export async function historiqueDossier(db: PrismaClient, s: Session, contactId: string) {
  const contact = await db.contact.findUnique({ where: { id: contactId } })
  const visibles = await responsablesVisibles(db, s)
  if (!contact || contact.atelierId !== s.atelierId || (visibles !== 'tous' && !visibles.includes(contact.responsableId))) {
    throw new ErreurMetier('INTROUVABLE', 'Dossier introuvable', 404)
  }
  const [visites, releves, devis, responsable] = await Promise.all([
    db.visite.findMany({ where: { contactId }, orderBy: { debut: 'desc' } }),
    db.releve.findMany({ where: { contactId }, orderBy: { creeLe: 'desc' } }),
    db.devis.findMany({ where: { contactId }, orderBy: { creeLe: 'desc' } }),
    db.utilisateur.findUnique({ where: { id: contact.responsableId } }),
  ])
  const [fiches, appels] = await Promise.all([
    db.fiche.findMany({ where: { releveId: { in: releves.map((r) => r.id) } }, orderBy: { creeLe: 'desc' } }),
    db.appel.findMany({ where: { devisId: { in: devis.map((d) => d.id) } }, orderBy: { date: 'desc' } }),
  ])
  return { contact, responsable, visites, releves, fiches, devis, appels }
}

export interface NouveauContact { prenom: string; nom: string; telephone: string; email: string; adresse: string; ville: string; responsableId?: string }

export async function creerContact(db: PrismaClient, s: Session, c: NouveauContact) {
  const propre = (x: unknown, max = 200) => (typeof x === 'string' ? x.trim().slice(0, max) : '')
  const data = { prenom: propre(c.prenom, 80), nom: propre(c.nom, 80), telephone: propre(c.telephone, 30), email: propre(c.email, 120), adresse: propre(c.adresse), ville: propre(c.ville, 80) }
  if (!data.prenom || !data.nom || !data.adresse) throw new ErreurMetier('CHAMPS', 'Prénom, nom et adresse sont obligatoires')
  const responsableId = s.role === 'ADMIN' && c.responsableId ? c.responsableId : s.userId
  if (!(await db.utilisateur.findFirst({ where: { id: responsableId, atelierId: s.atelierId } }))) throw new ErreurMetier('RESPONSABLE', 'Responsable inconnu')
  return db.contact.create({ data: { ...data, atelierId: s.atelierId, responsableId } })
}
