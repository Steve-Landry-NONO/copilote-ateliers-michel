import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { createElement, type ReactElement } from 'react'
import { renderToBuffer, type DocumentProps } from '@react-pdf/renderer'
import type { PrismaClient } from '@/generated/prisma/client'
import { ErreurMetier, exigerContact } from './acces'
import type { FicheCalculee, Intervention } from './calcul/types'
import { configEmail, destinataireEffectif, transportSmtp, verifierAdresse, type ConfigEmail, type TransportEmail } from './email'
import { parametresAtelier } from './fiche-service'
import { redigerEmailDevis } from './ia/assistant'
import type { IaProvider } from './ia/provider'
import { formatEuros } from './money'
import { DevisPdf, type DonneesDevisPdf } from './pdf/devis'
import { cheminStockage } from './releve-service'
import type { Session } from './session-jeton'

export { ErreurMetier }

/** Charge un devis de l'atelier et vérifie que son client est dans le portefeuille visible. */
export async function chargerDevis(db: PrismaClient, s: Session, devisId: string, date?: Date) {
  const devis = await db.devis.findUnique({ where: { id: devisId } })
  if (!devis || devis.atelierId !== s.atelierId) throw new ErreurMetier('INTROUVABLE', 'Devis introuvable', 404)
  await exigerContact(db, s, devis.contactId, date)
  const contact = await db.contact.findUniqueOrThrow({ where: { id: devis.contactId } })
  return { devis, contact }
}

/** Fiches des versions précédentes d'un devis révisé (de la plus récente à la plus ancienne). */
export async function fichesArchivees(db: PrismaClient, ficheId: string | null) {
  const res: { id: string; version: number; ttcCents: number; creeLe: Date }[] = []
  let courante = ficheId ? await db.fiche.findUnique({ where: { id: ficheId } }) : null
  while (courante) {
    const rev = (courante.entree as { revision?: RevisionDevis } | null)?.revision
    if (!rev?.precedenteFicheId) break
    const prec = await db.fiche.findUnique({ where: { id: rev.precedenteFicheId } })
    if (!prec) break
    res.push({ id: prec.id, version: rev.devisVersion - 1, ttcCents: rev.ancienTtcCents, creeLe: prec.creeLe })
    courante = prec
  }
  return res
}

/** Trace d'une révision, rangée dans `Fiche.entree.revision` de la nouvelle fiche. */
export interface RevisionDevis {
  devisId: string; devisVersion: number; precedenteFicheId: string | null
  ancienHtCents: number; ancienTtcCents: number; ancienStatut: string; ancienEnvoyeLe: string | null; date: string
}

async function donneesPdf(db: PrismaClient, s: Session, devisId: string, ficheId?: string): Promise<DonneesDevisPdf> {
  const { devis, contact } = await chargerDevis(db, s, devisId)
  if (!devis.ficheId) throw new ErreurMetier('SANS_FICHE', 'Devis historique : pas de fiche de calcul associée, PDF non disponible')
  if (ficheId && ficheId !== devis.ficheId && !(await fichesArchivees(db, devis.ficheId)).some((f) => f.id === ficheId)) {
    throw new ErreurMetier('INTROUVABLE', 'Version introuvable', 404)
  }
  const fiche = await db.fiche.findUniqueOrThrow({ where: { id: ficheId ?? devis.ficheId } })
  const resultat = fiche.resultat as unknown as FicheCalculee
  const [atelier, commercial, params, regles] = await Promise.all([
    db.atelier.findUniqueOrThrow({ where: { id: s.atelierId } }),
    db.utilisateur.findUniqueOrThrow({ where: { id: devis.responsableId } }),
    parametresAtelier(db, s.atelierId),
    db.regleTva.findMany({ where: { atelierId: s.atelierId, code: { in: [...new Set(resultat.lignes.map((l) => l.regleTva))] } } }),
  ])
  return {
    numero: devis.numero, version: devis.version, intervention: (fiche.entree as { contexte?: { intervention?: Intervention | null } }).contexte?.intervention ?? null,
    date: devis.creeLe, validiteJours: params.validiteJours, acomptePct: params.acomptePct, tauxHoraireCents: params.tauxHoraireCents,
    atelier, client: contact, commercial, fiche: resultat, regles,
  }
}

export async function genererPdfDevis(db: PrismaClient, s: Session, devisId: string): Promise<Buffer> {
  const d = await donneesPdf(db, s, devisId)
  const buf = await renderToBuffer(createElement(DevisPdf, { d }) as unknown as ReactElement<DocumentProps>)
  const relatif = `${s.atelierId}/devis/${d.numero}.pdf`
  const absolu = cheminStockage(relatif)
  await mkdir(path.dirname(absolu), { recursive: true })
  await writeFile(absolu, buf)
  await db.devis.update({ where: { id: devisId }, data: { pdfPath: relatif } })
  return buf
}

/** Sert le PDF déjà généré, ou le génère s'il manque. `ficheId` : version archivée d'un devis révisé (rendue à la volée). */
export async function lirePdfDevis(db: PrismaClient, s: Session, devisId: string, ficheId?: string): Promise<{ numero: string; fichier: string; contenu: Buffer }> {
  const { devis } = await chargerDevis(db, s, devisId)
  if (ficheId && ficheId !== devis.ficheId) {
    const archive = (await fichesArchivees(db, devis.ficheId)).find((f) => f.id === ficheId)
    const d = await donneesPdf(db, s, devisId, ficheId)
    const contenu = await renderToBuffer(createElement(DevisPdf, { d }) as unknown as ReactElement<DocumentProps>)
    return { numero: devis.numero, fichier: `${devis.numero}-v${archive?.version ?? 1}.pdf`, contenu }
  }
  const fichier = `${devis.numero}-v${devis.version}.pdf`
  if (devis.pdfPath) {
    try { return { numero: devis.numero, fichier, contenu: await readFile(cheminStockage(devis.pdfPath)) } } catch { /* régénéré ci-dessous */ }
  }
  return { numero: devis.numero, fichier, contenu: await genererPdfDevis(db, s, devisId) }
}

export async function preparerEmail(db: PrismaClient, s: Session, devisId: string, deps: { provider?: IaProvider } = {}): Promise<string> {
  const { devis, contact } = await chargerDevis(db, s, devisId)
  const [atelier, commercial, params] = await Promise.all([
    db.atelier.findUniqueOrThrow({ where: { id: s.atelierId } }),
    db.utilisateur.findUniqueOrThrow({ where: { id: devis.responsableId } }),
    parametresAtelier(db, s.atelierId),
  ])
  const { texte } = await redigerEmailDevis({
    prenomClient: contact.prenom, numero: devis.numero, totalTtc: formatEuros(devis.totalTtcCents).replace(/[\u202f\u00a0]/g, ' '),
    validiteJours: params.validiteJours, commercial: `${commercial.prenom} ${commercial.nom}`, atelier: atelier.raisonSociale,
  }, deps)
  await db.devis.update({ where: { id: devisId }, data: { emailBrouillon: texte } })
  return texte
}

/** `mail(j)` : message d'envoi à relire (brouillon existant, sinon rédigé par `preparerEmail` et ses garde-fous). */
export async function messageEnvoi(db: PrismaClient, s: Session, devisId: string, deps: { provider?: IaProvider } = {}) {
  const { devis, contact } = await chargerDevis(db, s, devisId)
  const texte = devis.emailBrouillon ?? await preparerEmail(db, s, devisId, deps)
  return {
    devisId, contactId: contact.id, numero: devis.numero, version: devis.version, destinataire: contact.email,
    objet: `Votre devis ${devis.numero} · v${devis.version}`, texte, fichier: `${devis.numero}-v${devis.version}.pdf`, pdf: !!devis.ficheId,
    envoi: modeEnvoi(),
  }
}

export const MOTIFS_REFUS = ['Prix', 'Délai', 'Concurrence', 'Autre'] as const

/** `mark(j, s)` : signé (relances arrêtées) ou refusé avec son motif. */
export async function changerStatut(db: PrismaClient, s: Session, devisId: string, e: { statut?: string; motif?: string }, date: Date = new Date()) {
  const { devis } = await chargerDevis(db, s, devisId)
  if (!['ENVOYE', 'RELANCE'].includes(devis.statut)) throw new ErreurMetier('STATUT', `Devis au statut ${devis.statut} : statut non modifiable`)
  if (e.statut === 'SIGNE') {
    return db.devis.update({ where: { id: devisId }, data: { statut: 'SIGNE', clotureLe: date, prochaineRelance: null, motifRefus: null } })
  }
  if (e.statut === 'REFUSE') {
    if (!MOTIFS_REFUS.includes(e.motif as (typeof MOTIFS_REFUS)[number])) throw new ErreurMetier('MOTIF', 'Choisissez le motif du refus')
    return db.devis.update({ where: { id: devisId }, data: { statut: 'REFUSE', clotureLe: date, prochaineRelance: null, motifRefus: e.motif } })
  }
  throw new ErreurMetier('STATUT', 'Statut inconnu')
}

/** `finish8` : préparation de commande d'un devis signé (aucune commande externe n'est passée). */
export async function preparerCommande(db: PrismaClient, s: Session, devisId: string, e: { date?: string; heure?: string; verifie?: boolean }, maintenant: Date = new Date()) {
  const { devis } = await chargerDevis(db, s, devisId)
  if (devis.statut !== 'SIGNE') throw new ErreurMetier('STATUT', 'Seul un devis signé peut être préparé pour commande')
  if (await db.demandePrix.count({ where: { devisId, statut: 'ATTENTE' } })) throw new ErreurMetier('PRIX_ATTENTE', 'Commande bloquée jusqu’à confirmation du fournisseur.')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(e.date ?? '') || !/^\d{2}:\d{2}$/.test(e.heure ?? '')) throw new ErreurMetier('DATE', 'Indiquez la date et l’heure de pose')
  const pose = new Date(`${e.date}T${e.heure}:00`)
  if (Number.isNaN(pose.getTime())) throw new ErreurMetier('DATE', 'Date de pose invalide')
  if (pose.getDay() === 0) throw new ErreurMetier('DIMANCHE', 'Sélectionnez un jour du lundi au samedi.')
  const aujourdHui = new Date(maintenant); aujourdHui.setHours(0, 0, 0, 0)
  if (pose < aujourdHui) throw new ErreurMetier('DATE', 'La date de pose est déjà passée')
  if (e.verifie !== true) throw new ErreurMetier('VERIFICATION', 'Cochez « Métré et références vérifiés »')
  return db.devis.update({ where: { id: devisId }, data: { poseLe: pose } })
}

/** Ce que l'écran doit annoncer : envoi réel (et vers qui en démo) ou simulé. Aucun secret n'en sort. */
export function modeEnvoi(config: ConfigEmail | null = configEmail()): { reel: boolean; redirection: string | null } {
  return { reel: !!config, redirection: config?.redirection ?? null }
}

/**
 * Envoi du devis relu par le commercial : par SMTP si configuré (PDF joint), sinon simulé.
 * Le devis n'est marqué envoyé qu'après un envoi réussi.
 */
export async function envoyerDevis(
  db: PrismaClient, s: Session, devisId: string,
  e: { destinataire?: string; objet?: string; texte?: string },
  deps: { config?: ConfigEmail | null; transport?: TransportEmail } = {},
  date: Date = new Date(),
): Promise<{ devis: Awaited<ReturnType<typeof marquerEnvoye>>; mode: 'simule' | 'reel'; a: string }> {
  const { devis, contact } = await chargerDevis(db, s, devisId)
  if (!['PRET', 'ENVOYE'].includes(devis.statut)) throw new ErreurMetier('STATUT', `Devis au statut ${devis.statut} : envoi impossible`)
  const destinataire = verifierAdresse(e.destinataire?.trim() || contact.email)
  const texte = (e.texte ?? devis.emailBrouillon ?? '').slice(0, 5000)
  const config = deps.config === undefined ? configEmail() : deps.config
  if (!config) return { devis: await marquerEnvoye(db, s, devisId, date, texte), mode: 'simule', a: destinataire }

  const a = destinataireEffectif(destinataire, config)
  const [pdf, commercial] = await Promise.all([
    lirePdfDevis(db, s, devisId),
    db.utilisateur.findUnique({ where: { id: devis.responsableId } }),
  ])
  const transport = deps.transport ?? transportSmtp(config)
  try {
    await transport.envoyer({
      de: config.expediteur, a, repondreA: commercial?.email, objet: e.objet?.trim() || `Votre devis ${devis.numero} · v${devis.version}`,
      texte: a === destinataire ? texte : `[Démo · destinataire prévu : ${destinataire}]\n\n${texte}`,
      pieceJointe: { nom: pdf.fichier, contenu: pdf.contenu },
    })
  } catch (err) {
    console.error('Envoi SMTP', err instanceof Error ? err.message : err)
    throw new ErreurMetier('ENVOI', 'Le serveur d’e-mail a refusé l’envoi. Vérifiez SMTP_USER et le mot de passe d’application.', 502)
  }
  return { devis: await marquerEnvoye(db, s, devisId, date, texte), mode: 'reel', a }
}

/** L'humain a envoyé le devis lui-même : on trace et on planifie la première relance. */
export async function marquerEnvoye(db: PrismaClient, s: Session, devisId: string, date: Date = new Date(), emailBrouillon?: string) {
  const { devis } = await chargerDevis(db, s, devisId)
  if (!['PRET', 'ENVOYE'].includes(devis.statut)) throw new ErreurMetier('STATUT', `Devis au statut ${devis.statut} : envoi impossible`)
  const params = await parametresAtelier(db, s.atelierId)
  const prochaine = new Date(date.getTime() + (params.relanceJours[0] ?? 3) * 86400000)
  return db.devis.update({ where: { id: devisId }, data: {
    statut: 'ENVOYE', envoyeLe: date, prochaineRelance: prochaine, ...(emailBrouillon !== undefined ? { emailBrouillon: emailBrouillon.slice(0, 5000) } : {}),
  } })
}
