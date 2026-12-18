import { ErreurMetier } from './acces'

/*
 * Envoi des e-mails par SMTP (Gmail : smtp.gmail.com, port 465, mot de passe d'application).
 * Sans SMTP_HOST / SMTP_USER / SMTP_PASS dans .env.local, l'envoi reste simulé.
 * MAIL_REDIRECTION : toute l'adresse de destination est remplacée par celle-ci (démo).
 */

export interface ConfigEmail { hote: string; port: number; utilisateur: string; motDePasse: string; expediteur: string; redirection?: string }
export interface MessageSortant { de: string; a: string; repondreA?: string; objet: string; texte: string; pieceJointe: { nom: string; contenu: Buffer } }
export interface TransportEmail { envoyer: (m: MessageSortant) => Promise<unknown> }

export function configEmail(env: Record<string, string | undefined> = process.env): ConfigEmail | null {
  const hote = env.SMTP_HOST?.trim(), utilisateur = env.SMTP_USER?.trim(), motDePasse = env.SMTP_PASS?.trim()
  if (!hote || !utilisateur || !motDePasse) return null
  const port = Number(env.SMTP_PORT) || 465
  return { hote, port, utilisateur, motDePasse, expediteur: env.MAIL_FROM?.trim() || utilisateur, redirection: env.MAIL_REDIRECTION?.trim() || undefined }
}

const ADRESSE = /^[^\s@,;<>"()]+@[^\s@,;<>"()]+\.[^\s@,;<>"().]+$/
/** Domaines réservés aux exemples : jamais de vrai envoi vers eux. */
const FICTIF = /@(.*\.)?(exemple\.fr|example\.(com|org|net)|example|test|invalid|localhost)$/i

export function verifierAdresse(a: string): string {
  const x = a.trim()
  if (!ADRESSE.test(x)) throw new ErreurMetier('EMAIL', 'Adresse e-mail du destinataire invalide')
  return x
}

/** Adresse réellement utilisée : la redirection de démo si elle existe, sinon le client (jamais une adresse fictive). */
export function destinataireEffectif(destinataire: string, c: ConfigEmail): string {
  if (c.redirection) return verifierAdresse(c.redirection)
  if (FICTIF.test(destinataire.trim().replace(/\.+$/, ''))) {
    throw new ErreurMetier('ADRESSE_FICTIVE', 'Adresse fictive : renseignez MAIL_REDIRECTION pour la démo, ou une vraie adresse client.')
  }
  return destinataire
}

export function transportSmtp(c: ConfigEmail): TransportEmail {
  return {
    envoyer: async (m) => {
      const nodemailer = await import('nodemailer')
      const t = nodemailer.createTransport({ host: c.hote, port: c.port, secure: c.port === 465, auth: { user: c.utilisateur, pass: c.motDePasse } })
      await t.sendMail({
        from: m.de, to: m.a, replyTo: m.repondreA, subject: m.objet, text: m.texte,
        attachments: [{ filename: m.pieceJointe.nom, content: m.pieceJointe.contenu, contentType: 'application/pdf' }],
      })
    },
  }
}
