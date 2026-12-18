'use client'
/* Panneau dossier et fenêtres liées de la maquette V9 : detail, comm8, ownership, state, priceTag, status8, sign8, refusal, callForm,
   order8, confirmPrice / reprice8, mail, preview, archived8, detailMedia, supplier8. Les montants viennent tous du serveur. */
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import type { DetailDossier } from '@/lib/dossier-detail'
import type { EtiquettePrix, LigneAttente, ResultatConfirmation } from '@/lib/prix-fournisseurs'
import { appeler, useCoque } from '../coque'
import { Erreur, fmt8, Icone, money2, Note, Pair, Pill } from '../ui'

const message = (e: unknown) => (e instanceof Error ? e.message : 'Erreur inattendue')
const isoJour = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const plusJours = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return d }
const enCents = (v: string) => { const n = Number(String(v).replace(',', '.')); return Number.isFinite(n) ? Math.round(n * 100) : NaN }

/** Coordonnées utiles à l'appel et au panneau. */
export interface Coordonnees { telephone?: string | null; email?: string | null; adresse?: string | null }
/** Ce dont `callForm` a besoin. */
export interface InfoAppel { devisId: string; contactId: string; nom: string; coordonnees: Coordonnees }

/** Brouillons du message par devis (la maquette les garde sur l'objet devis le temps de la session). */
const brouillons = new Map<string, { destinataire: string; objet: string; texte: string }>()

/** Messages demandés en avance (la rédaction IA prend quelques secondes) : un seul appel par devis. */
const messagesEnCours = new Map<string, Promise<{ message: Message }>>()

/** Lance la rédaction du message dès que le devis est affiché : il est prêt quand on clique. */
export function prechargerMessage(devisId: string): Promise<{ message: Message }> {
  let p = messagesEnCours.get(devisId)
  if (!p) {
    p = appeler<{ message: Message }>(`/api/devis/${devisId}/email`)
    p.catch(() => messagesEnCours.delete(devisId))
    messagesEnCours.set(devisId, p)
  }
  return p
}

/** `comm8(a)` : téléphone, e-mail, adresse vers Google Maps. */
export function Comm8({ c }: { c: Coordonnees }) {
  const tel = String(c.telephone ?? '').replace(/[^+0-9]/g, '')
  const mail = c.email ?? ''
  return (
    <div className="comm8">
      {tel ? <a href={`tel:${tel}`}>{c.telephone}</a> : 'Téléphone à compléter'}
      {mail ? <a href={`mailto:${encodeURIComponent(mail)}`}>{mail}</a> : 'E-mail à compléter'}
      {c.adresse && <a target="_blank" rel="noopener noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(c.adresse)}`}>{c.adresse} ↗</a>}
    </div>
  )
}

/** `priceTag(d)` */
export function PriceTag({ p }: { p: EtiquettePrix | null }) {
  if (!p) return <>—</>
  return <><Pill c={p.c}>{p.texte}</Pill>{p.ecart && <small>{money2(p.ecart.cents)} · {fmt8(p.ecart.pct)} %</small>}</>
}

/** `ownership(d)` */
function Ownership({ r }: { r: DetailDossier['responsable'] }) {
  if (!r.remplacant) return <b>{r.titulaire}</b>
  return <><b>{r.remplacant} · remplacement</b><small>Titulaire · {r.titulaire}<br />Retour le {r.retourLe}</small></>
}

function telecharger(url: string) {
  const a = document.createElement('a')
  a.href = `${url}${url.includes('?') ? '&' : '?'}telecharger`
  a.click()
}

/** Navigation entre les fenêtres du dossier (la fenêtre #pop est unique, chaque fenêtre remplace la précédente). */
export function useDossier() {
  const { ouvrir, toast } = useCoque()
  const nav = {
    async detail(contactId: string) {
      ouvrir({ titre: 'Dossier', corps: <div className="chargement8" aria-busy="true" aria-label="Chargement du dossier"><i /><i /><i /><i /></div>, classe: 'drawer8' })
      try {
        const { dossier } = await appeler<{ dossier: DetailDossier }>(`/api/dossiers/${contactId}`)
        ouvrir({ titre: dossier.contact.nom, corps: <Panneau d={dossier} />, classe: 'drawer8' })
      } catch (e) { toast(message(e)) }
    },
    async message(devisId: string) {
      try {
        const { message: m } = await prechargerMessage(devisId)
        messagesEnCours.delete(devisId)
        ouvrir({ titre: 'Relire le message', corps: <Mail m={m} /> })
      } catch (e) { toast(message(e)) }
    },
    async fournisseur(id: string) {
      try {
        const { fournisseur } = await appeler<{ fournisseur: FicheFournisseur }>(`/api/fournisseurs/${id}`)
        ouvrir({ titre: fournisseur.nom, corps: <Supplier f={fournisseur} /> })
      } catch (e) { toast(message(e)) }
    },
    async confirmerPrix(devisId: string) {
      try {
        const a = await appeler<Apercu>(`/api/devis/${devisId}/prix`)
        if (!a.lignes.length) return toast('Aucun prix fournisseur à confirmer.')
        ouvrir({ titre: 'Confirmation des prix', corps: <ConfirmPrice a={a} /> })
      } catch (e) { toast(message(e)) }
    },
    appel(i: InfoAppel) { ouvrir({ titre: `Appel · ${i.nom}`, corps: <CallForm i={i} /> }) },
  }
  return nav
}

/** `detail(j)` : panneau dossier. */
function Panneau({ d }: { d: DetailDossier }) {
  const { ouvrir, actions } = useCoque()
  const nav = useDossier()
  const router = useRouter()
  const dv = d.devis
  const aEnvoyer = dv?.statut === 'PRET' ? dv.id : null
  useEffect(() => { if (aEnvoyer) prechargerMessage(aEnvoyer).catch(() => {}) }, [aEnvoyer])
  const lecteur = () => dv && ouvrir({ titre: dv.numero, classe: 'reader8', corps: <Lecteur titre={dv.numero} url={dv.pdf ? `/api/devis/${dv.id}/pdf` : null} retour={() => nav.detail(d.contact.id)} libelleRetour="Retour au dossier" /> })
  const infoAppel: InfoAppel | null = dv ? { devisId: dv.id, contactId: d.contact.id, nom: d.contact.nom, coordonnees: d.contact } : null
  let principal: ReactNode = null
  if (dv?.enCours) {
    principal = <>
      <button type="button" className="action" onClick={() => nav.appel(infoAppel!)}>Noter un appel</button>
      <button type="button" className="action outline" onClick={() => ouvrir({ titre: 'Mettre à jour le statut', corps: <Status8 d={d} /> })}>Mettre à jour le statut</button>
    </>
  } else if (!dv && d.releve) {
    principal = <button type="button" className="action" onClick={() => router.push(`/releve/${d.releve!.id}`)}>Reprendre</button>
  } else if (!dv) {
    principal = <button type="button" className="action" onClick={() => actions.planifier(d.contact.id)}>Planifier la visite</button>
  } else if (dv.statut === 'PRET') {
    principal = <button type="button" className="action" onClick={() => nav.message(dv.id)}>Relire le brouillon</button>
  } else if (dv.statut === 'SIGNE' && !d.prixEnAttente) {
    principal = <button type="button" className="action" onClick={() => ouvrir({ titre: 'Préparer la commande', corps: <Order8 d={d} /> })}>{dv.poseLe ? 'Voir la commande' : 'Préparer la commande'}</button>
  }
  return (
    <>
      <Ownership r={d.responsable} />
      <Comm8 c={d.contact} />
      <Pair a="Origine" b={d.contact.origine} />
      <button type="button" className="link" onClick={() => actions.modifierContact(d.contact.id)}>Modifier les coordonnées</button>
      <div className="part pills"><Pill c={d.etat.c}>{d.etat.texte}</Pill>{d.prix && <PriceTag p={d.prix} />}</div>
      {dv && <>
        <h3>{dv.numero} · v{dv.version}</h3>
        <Pair a="HT" b={money2(dv.htCents)} />
        <Pair a="TTC" b={money2(dv.ttcCents)} />
        <div className="pills">
          <button type="button" className="action outline" onClick={lecteur}>Voir le devis</button>
          <button type="button" className="link" onClick={() => (dv.pdf ? telecharger(`/api/devis/${dv.id}/pdf`) : lecteur())}>Télécharger le PDF</button>
          {d.versions.map((v) => (
            <button key={v.url} type="button" className="link" onClick={() => ouvrir({ titre: 'Version archivée', classe: 'reader8', corps: <Lecteur titre={v.libelle} url={v.url} retour={() => nav.detail(d.contact.id)} libelleRetour="Retour au dossier" archive /> })}>{v.libelle}</button>
          ))}
        </div>
      </>}
      {d.ouvrages.map((o, k) => (
        <div key={k} className="part"><b>{o.libelle}</b><br />
          <button type="button" className="link" onClick={() => o.fournisseurId && nav.fournisseur(o.fournisseurId)}>{o.reference}</button>
        </div>
      ))}
      <Note c={d.action.danger ? 'danger' : ''}>{d.action.texte}</Note>
      <div className="pills">
        {principal}
        {d.prixEnAttente && dv && <button type="button" className="action outline" onClick={() => nav.confirmerPrix(dv.id)}>Confirmer le prix</button>}
      </div>
      {dv?.statut === 'SIGNE' && d.prixEnAttente && <Erreur>Commande bloquée jusqu’à confirmation du fournisseur.</Erreur>}
      <div className="part pills">
        {d.releve && <button type="button" className="link" onClick={() => ouvrir({ titre: 'Relevé de visite', corps: <DetailMedia d={d} /> })}>Relevé et médias</button>}
        {d.peutTransferer && <button type="button" className="link" onClick={() => actions.transferer(d.contact.id)}>Transférer le contact</button>}
      </div>
      <h3 className="part">Historique</h3>
      {d.historique.map((t, k) => <p key={k}>{t}</p>)}
    </>
  )
}

/** `preview(j)` / `archived8(j, i)` : notre PDF serveur affiché dans `div.pages8`. */
function Lecteur({ titre, url, retour, libelleRetour, archive = false }: { titre: string; url: string | null; retour: () => void; libelleRetour: string; archive?: boolean }) {
  const indisponible = <Note>PDF non disponible : ce devis historique n’a pas de fiche de calcul.</Note>
  if (archive) {
    return <>
      <button type="button" className="link" onClick={retour}>{libelleRetour}</button>
      <div className="pages8">{url ? <iframe src={url} title={titre} style={{ width: '100%', height: '75vh', border: 0, display: 'block' }} /> : indisponible}</div>
    </>
  }
  return <>
    <div className="between wrap8">
      <button type="button" className="link" onClick={retour}>{libelleRetour}</button>
      {url && <button type="button" className="action" onClick={() => telecharger(url)}>Télécharger le PDF</button>}
    </div>
    <div className="pages8">{url ? <iframe src={url} title={`Devis ${titre}`} style={{ width: '100%', height: '75vh', border: 0, display: 'block' }} /> : indisponible}</div>
  </>
}

/** `status8(j)` */
function Status8({ d }: { d: DetailDossier }) {
  const { ouvrir } = useCoque()
  return <>
    <p>{d.contact.nom} · {money2(d.devis!.ttcCents)}</p>
    <button type="button" className="action" onClick={() => ouvrir({ titre: 'Confirmer la signature ?', corps: <Sign8 d={d} /> })}>Signé</button>{' '}
    <button type="button" className="action outline" onClick={() => ouvrir({ titre: 'Motif du refus', corps: <Refusal d={d} /> })}>Refusé</button>
  </>
}

/** `sign8(j)` puis `mark(j, 3)` */
function Sign8({ d }: { d: DetailDossier }) {
  const { toast, rafraichir } = useCoque()
  const nav = useDossier()
  const [occupe, setOccupe] = useState(false)
  const signer = async () => {
    setOccupe(true)
    try {
      await appeler(`/api/devis/${d.devis!.id}/statut`, { json: { statut: 'SIGNE' } })
      rafraichir(); toast('Signature enregistrée'); await nav.detail(d.contact.id)
    } catch (e) { toast(message(e)); setOccupe(false) }
  }
  return <>
    <p>Les relances client seront arrêtées pour {d.contact.nom}.</p>
    <button type="button" className="action" disabled={occupe} onClick={signer}>Confirmer la signature</button>{' '}
    <button type="button" className="link" onClick={() => nav.detail(d.contact.id)}>Annuler</button>
  </>
}

/** `refusal(j)` puis `mark(j, 4)` */
function Refusal({ d }: { d: DetailDossier }) {
  const { toast, rafraichir, fermer } = useCoque()
  const [motif, setMotif] = useState('Prix')
  const refuser = async () => {
    try {
      await appeler(`/api/devis/${d.devis!.id}/statut`, { json: { statut: 'REFUSE', motif } })
      fermer(); rafraichir(); toast('Refus enregistré')
    } catch (e) { toast(message(e)) }
  }
  return <>
    <label>Motif<select id="reason" value={motif} onChange={(e) => setMotif(e.target.value)}>
      {['Prix', 'Délai', 'Concurrence', 'Autre'].map((m) => <option key={m}>{m}</option>)}
    </select></label><br />
    <button type="button" className="action" onClick={refuser}>Confirmer le refus</button>
  </>
}

/** `callForm(j)` puis `callLog` */
function CallForm({ i }: { i: InfoAppel }) {
  const { toast, rafraichir, fermer } = useCoque()
  const [resultat, setResultat] = useState<number | null>(null)
  const [quand, setQuand] = useState(isoJour(plusJours(1)))
  const [note, setNote] = useState('')
  const envoyer = async (e: FormEvent) => {
    e.preventDefault()
    if (resultat === null) return
    if (resultat === 2 && quand < isoJour(plusJours(1))) return
    try {
      await appeler(`/api/devis/${i.devisId}/appel`, { json: { resultat: ['PAS_DE_REPONSE', 'JOINT', 'RAPPELER'][resultat], note, ...(resultat === 2 ? { rappelLe: quand } : {}) } })
      fermer(); rafraichir(); toast('Appel enregistré')
    } catch (err) { toast(message(err)) }
  }
  return <>
    <Comm8 c={i.coordonnees} />
    <form onSubmit={envoyer}>
      <h3>Résultat de l’appel *</h3>
      {['Pas joint', 'Joint', 'Rappeler le…'].map((t, k) => (
        <label key={t} className="check"><input type="radio" name="result8" value={k} required checked={resultat === k} onChange={() => setResultat(k)} />{t}</label>
      ))}
      <label>Date de rappel<input id="when" type="date" value={quand} required disabled={resultat !== 2} min={isoJour(plusJours(1))} onChange={(e) => setQuand(e.target.value)} /></label>
      <label>Note<input id="memo" type="text" value={note} onChange={(e) => setNote(e.target.value)} /></label>
      <button className="action wide">Enregistrer l’appel</button>
    </form>
  </>
}

/** `order8(j)` puis `finish8` */
function Order8({ d }: { d: DetailDossier }) {
  const { toast, rafraichir, fermer } = useCoque()
  const dv = d.devis!
  const pose = dv.poseLe ? new Date(dv.poseLe) : null
  const [jour, setJour] = useState(pose ? isoJour(pose) : isoJour(plusJours(7)))
  const [heure, setHeure] = useState(pose ? pose.toTimeString().slice(0, 5) : '09:00')
  const [verifie, setVerifie] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)
  const envoyer = async (e: FormEvent) => {
    e.preventDefault()
    if (!new Date(jour).getUTCDay()) return setErreur('Sélectionnez un jour du lundi au samedi.')
    try {
      await appeler(`/api/devis/${dv.id}/commande`, { json: { date: jour, heure, verifie } })
      fermer(); rafraichir(); toast('Préparation enregistrée · pose ajoutée à l’agenda')
    } catch (err) { setErreur(message(err)) }
  }
  return <>
    <p>{d.contact.nom} · {dv.numero}</p>
    {d.ouvrages.map((o, k) => <Pair key={k} a={o.fournisseur} b={`${o.quantite} × ${o.ref}`} />)}
    <form onSubmit={envoyer}>
      <label>Date de pose *<input id="pose8" type="date" value={jour} required min={isoJour(new Date())} onChange={(e) => setJour(e.target.value)} /></label>
      <label>Heure *<input id="pt8" type="time" value={heure} required onChange={(e) => setHeure(e.target.value)} /></label>
      <label className="check"><input type="checkbox" required checked={verifie} onChange={(e) => setVerifie(e.target.checked)} /> Métré et références vérifiés</label>
      <div id="err8">{erreur && <Erreur>{erreur}</Erreur>}</div>
      <button className="action wide">Enregistrer la préparation</button>
    </form>
    <p>Aucune commande externe ne sera passée.</p>
  </>
}

interface Apercu { devis: { id: string; numero: string; version: number; client: string; contactId: string }; lignes: LigneAttente[]; resultat: ResultatConfirmation | null }

/** `confirmPrice(j)` + `reprice8` (aperçu serveur à chaque saisie) + `resolvePrice` (validation). */
function ConfirmPrice({ a }: { a: Apercu }) {
  const { toast, rafraichir } = useCoque()
  const nav = useDossier()
  const [saisies, setSaisies] = useState<Record<string, string>>(() => Object.fromEntries(a.lignes.map((l) => [l.demandeId, String(l.puInitialCents / 100)])))
  const [resultat, setResultat] = useState<ResultatConfirmation | null>(null)
  const [refuse, setRefuse] = useState(false)
  const [occupe, setOccupe] = useState(false)
  const tour = useRef(0)
  const minuteur = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const enPrix = (x: Record<string, string>) => Object.fromEntries(Object.entries(x).map(([k, v]) => [k, enCents(v)]))
  const prix = () => enPrix(saisies)
  const invalide = refuse || Object.values(prix()).some((v) => !(v > 0))
  /** `reprice8` : le serveur recalcule totaux, écart et décision (aucune écriture). */
  const recalculer = (x: Record<string, string>) => {
    const n = ++tour.current
    clearTimeout(minuteur.current)
    const p = enPrix(x)
    if (Object.values(p).some((v) => !(v > 0))) return
    minuteur.current = setTimeout(() => {
      appeler<Apercu>(`/api/devis/${a.devis.id}/prix`, { json: { prix: p } })
        .then((r) => { if (n === tour.current) { setRefuse(false); setResultat(r.resultat) } })
        .catch(() => { if (n === tour.current) setRefuse(true) })
    }, 200)
  }
  const saisir = (id: string, v: string) => { const x = { ...saisies, [id]: v }; setSaisies(x); recalculer(x) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { recalculer(saisies); return () => clearTimeout(minuteur.current) }, [])
  const valider = async (e: FormEvent) => {
    e.preventDefault()
    setOccupe(true)
    try {
      await appeler(`/api/devis/${a.devis.id}/prix`, { json: { prix: prix(), valider: true } })
      rafraichir(); toast('Prix confirmé'); await nav.detail(a.devis.contactId)
    } catch (err) { toast(message(err)); setOccupe(false) }
  }
  return <>
    <p>{a.devis.client} · {a.devis.numero}</p>
    <form onSubmit={valider}>
      {a.lignes.map((l) => (
        <div key={l.demandeId} className="part">
          <b>{l.fournisseur} · {l.famille}</b>
          <p>{l.reference} · {l.quantite} × {money2(l.puInitialCents)} HT</p>
          <label>Prix confirmé par unité HT *<input id={`unit8${l.demandeId}`} type="number" min={0} step="any" required value={saisies[l.demandeId]} onChange={(e) => saisir(l.demandeId, e.target.value)} /></label>
        </div>
      ))}
      <div id="verdict" className="part">
        {invalide ? <Erreur>Chaque prix doit être supérieur à zéro.</Erreur> : resultat && <>
          <Pair a="Nouveau total HT" b={money2(resultat.nouveauHtCents)} />
          <Pair a="TTC initial" b={money2(resultat.ttcInitialCents)} />
          <Pair a="TTC confirmé" b={money2(resultat.nouveauTtcCents)} />
          <div className={resultat.ecartTtcCents > 0 ? 'up8' : 'down8'}><Pair a="Écart TTC" b={`${money2(resultat.ecartTtcCents)} · ${fmt8(resultat.ecartPct)} %`} /></div>
          <Note>{resultat.decision}</Note>
        </>}
      </div>
      <button className="action wide" id="commit8" disabled={invalide || !resultat || occupe}>Valider la confirmation</button>
    </form>
  </>
}

interface Message { devisId: string; contactId: string; numero: string; version: number; destinataire: string; objet: string; texte: string; fichier: string; pdf: boolean; envoi: { reel: boolean; redirection: string | null } }

/** `mail(j)` puis `sendDemo(j)` */
function Mail({ m }: { m: Message }) {
  const { ouvrir, toast, fermer, rafraichir } = useCoque()
  const nav = useDossier()
  const router = useRouter()
  const b = brouillons.get(m.devisId) ?? { destinataire: m.destinataire, objet: m.objet, texte: m.texte }
  const [v, setV] = useState(b)
  const [occupe, setOccupe] = useState(false)
  const maj = (x: Partial<typeof v>) => setV((y) => { const z = { ...y, ...x }; brouillons.set(m.devisId, z); return z })
  const envoyer = async (e: FormEvent) => {
    e.preventDefault()
    setOccupe(true)
    try {
      const r = await appeler<{ mode: 'simule' | 'reel'; a: string }>(`/api/devis/${m.devisId}/envoyer`, { json: { email: v.texte, destinataire: v.destinataire, objet: v.objet } })
      brouillons.delete(m.devisId)
      fermer(); toast(r.mode === 'reel' ? `Devis envoyé à ${r.a} · relance programmée` : 'Envoi simulé · relance programmée'); router.push('/dossiers'); rafraichir()
    } catch (err) { toast(message(err)); setOccupe(false) }
  }
  const apercu = () => ouvrir({ titre: m.numero, classe: 'reader8', corps: <Lecteur titre={m.numero} url={m.pdf ? `/api/devis/${m.devisId}/pdf` : null} retour={() => nav.message(m.devisId)} libelleRetour="Retour au message" /> })
  return (
    <form onSubmit={envoyer}>
      <label>Destinataire *<input id="to8" type="email" required value={v.destinataire} onChange={(e) => maj({ destinataire: e.target.value })} /></label>
      <label>Objet *<input id="subject8" type="text" required value={v.objet} onChange={(e) => maj({ objet: e.target.value })} /></label>
      <label>Message *<textarea rows={10} required value={v.texte} onChange={(e) => maj({ texte: e.target.value })} /></label>
      <button type="button" className="file8" onClick={apercu}><b>PDF</b> {m.fichier} · Ouvrir</button>
      {!m.envoi.reel ? <small>Mode démo · Aucun message externe ne sera envoyé.</small>
        : m.envoi.redirection ? <small>Mode démo · Le message part vers {m.envoi.redirection}, avec le PDF joint.</small>
        : <small>Le message part vers le client, avec le PDF joint.</small>}
      <button className="action wide" disabled={occupe}>{m.envoi.reel ? 'Envoyer le devis' : 'Confirmer l’envoi simulé'}</button>
    </form>
  )
}

/** `detailMedia(j)` : notes, mémo vocal et photos du relevé (servis par /api/fichiers). */
function DetailMedia({ d }: { d: DetailDossier }) {
  const nav = useDossier()
  const r = d.releve!
  return <>
    <button type="button" className="link" onClick={() => nav.detail(d.contact.id)}>Retour au dossier</button>
    <p>{d.contact.nom} · {d.contact.telephone} · {d.contact.email}</p>
    <p>{r.notes || 'Aucune note saisie.'}</p>
    {r.memo && <audio controls src={r.memo} />}
    {/* eslint-disable-next-line @next/next/no-img-element -- photos privées servies par /api/fichiers */}
    {r.photos.map((p) => <img key={p.url} style={{ width: '100%' }} src={p.url} alt={p.nom} />)}
  </>
}

export interface FicheFournisseur {
  id: string; nom: string; email: string | null; interne: boolean; accord: string; finAccord: string | null; remisePct: number
  delaiJours: number; familles: string[]; demandes: { contactId: string; client: string; numero: string; ville: string }[]
}

/** `supplier8(i)` */
function Supplier({ f }: { f: FicheFournisseur }) {
  const nav = useDossier()
  return <>
    <p>{f.interne ? 'Atelier' : 'Service commandes'}</p>
    <Comm8 c={{ email: f.email }} />
    <Pair a="Accord-cadre" b={f.accord} />
    <Pair a="Délai indicatif" b={`${f.delaiJours} jours`} />
    <p>{f.familles.join(' · ')}</p>
    <h3>Demandes en attente</h3>
    {f.demandes.length ? f.demandes.map((x) => (
      <button key={x.numero} type="button" className="visit" onClick={() => nav.detail(x.contactId)}>
        <div className="grow"><b>{x.client}</b><small>{x.numero} · {x.ville}</small></div><Icone i={8} />
      </button>
    )) : 'Aucune demande'}
  </>
}
