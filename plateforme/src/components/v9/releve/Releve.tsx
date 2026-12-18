'use client'
/* Relevé en 6 étapes avec le résumé chiffré à droite : `wizard`, `updateBill`, `next7`, `parse7`, `sample`, `reject7`/`discard7`, `saveDeal`, `paper8`. */
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import type { ContexteReleve, DetailsOuvrage, PhotoReleve } from '@/lib/releve-service'
import { appeler, useCoque } from '../coque'
import { prechargerMessage } from '../dossier/panneau'
import { Box, Entete, Erreur, fmt8, Icone, money2, Note, Pair, plural8 } from '../ui'
import { ClientChantier, FicheControle, Logistique, Options, Produit, ReleveJoint, TvaControle, type PropsEtape } from './etapes'
import { PanneauMedias, useMedias } from './medias'
import {
  cleLocale, complet, corps, ETAPES, familles, gammeDe, ouvrageVide, SUIVANTE, versBrouillon, versMm,
  type Brouillon, type Etat, type OuvrageUI, type Simulation,
} from './modele'

interface Analyse { source: string; erreur?: string; transcription?: string }

/** Exemples fictifs de `sample(k)`. */
function exemple(e: Etat, k: number, d: Brouillon): Brouillon {
  const g = familles(e).includes('Fenêtre PVC') ? 'Fenêtre PVC' : familles(e)[0]
  return {
    ...d, nomComplet: 'Julie Moreau', telephone: '06 00 00 00 34', email: 'julie@example.test', adresse: '12 rue des Lilas, 49100 Angers',
    contexte: { ...d.contexte, logementPlus2Ans: true },
    notes: `2 fenêtres PVC blanches ${k ? '1450 × 1180 mm' : '1230 × 1180 mm'}, dépose comprise.`,
    ouvrages: [{ ...ouvrageVide(e, g, 2), largeurCm: k ? 145 : 123, hauteurCm: 118 }],
  }
}

function etapeInitiale(e: Etat): number {
  if (e.devis && e.fiche?.decision === 'VALIDEE') return 5
  return Math.min(Math.max(e.releve.contexte.etape - 1, 0), 4)
}

export function Releve({ initial, aujourdhui, sousTitreVisite }: { initial: Etat; aujourdhui: string; sousTitreVisite: string | null }) {
  const { toast, ouvrir, fermer, actions } = useCoque()
  const router = useRouter()
  const id = initial.releve.id
  const [etat, setEtat] = useState<Etat>(initial)
  const [d, setD] = useState<Brouillon>(() => {
    const b = versBrouillon(initial)
    return b.ouvrages.length ? b : { ...b, ouvrages: [ouvrageVide(initial, initial.visite?.famille, initial.visite?.quantite)] }
  })
  const [cle, setCle] = useState(0)
  const [sim, setSim] = useState<Simulation | null>(initial.simulation)
  const [erreurSim, setErreurSim] = useState<string | null>(initial.erreurSimulation)
  const [step, setStep] = useState(() => etapeInitiale(initial))
  const [occupe, setOccupe] = useState(false)
  /** Le devis affiché correspond-il encore à la saisie ? (`D.approved`) */
  const [approuve, setApprouve] = useState(() => etapeInitiale(initial) === 5)
  const m = useMedias(toast)

  const dRef = useRef(d)
  const minuteur = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const chaine = useRef<Promise<unknown>>(Promise.resolve())

  const rafraichirSimulation = useCallback(async () => {
    try { setSim(await appeler<Simulation>(`/api/releves/${id}/simulation`)); setErreurSim(null) } catch (e) { setErreurSim((e as Error).message) }
  }, [id])

  /** Enregistre le brouillon (file d'attente : un PATCH à la fois), puis met à jour le résumé chiffré. */
  const enregistrer = useCallback((extra: object = {}): Promise<boolean> => {
    clearTimeout(minuteur.current)
    const p = chaine.current.then(async () => {
      const b = dRef.current
      try {
        const e = await appeler<Etat>(`/api/releves/${id}`, { method: 'PATCH', json: { ...corps(b), ...extra } })
        setEtat(e)
        // Identifiants des ouvrages créés : reportés sur le brouillon par position.
        if (e.ouvrages.length === b.ouvrages.length) {
          const ids = new Map(b.ouvrages.map((o, i) => [o.k, e.ouvrages[i].id]))
          const n = { ...dRef.current, ouvrages: dRef.current.ouvrages.map((o) => (o.id || !ids.get(o.k) ? o : { ...o, id: ids.get(o.k) })) }
          dRef.current = n
          setD(n)
        }
        await rafraichirSimulation()
        return true
      } catch (err) {
        toast((err as Error).message)
        return false
      }
    })
    chaine.current = p.catch(() => {})
    return p
  }, [id, rafraichirSimulation, toast])

  /** `changeValue` : modifie le brouillon et programme l'enregistrement. */
  const modifier = useCallback((f: (b: Brouillon) => Brouillon) => {
    const n = f(dRef.current)
    dRef.current = n
    setD(n)
    setApprouve(false)
    clearTimeout(minuteur.current)
    minuteur.current = setTimeout(() => void enregistrer(), 500)
  }, [enregistrer])

  useEffect(() => () => clearTimeout(minuteur.current), [])
  // Étape Devis : le message est rédigé en arrière-plan pendant la relecture du PDF.
  const devisAffiche = step === 5 ? etat.devis?.id : undefined
  useEffect(() => { if (devisAffiche) prechargerMessage(devisAffiche).catch(() => {}) }, [devisAffiche])

  /** Recharge le brouillon depuis le serveur (après lecture IA ou calcul du trajet). */
  function recharger(e: Etat) {
    const b = versBrouillon(e)
    const n = b.ouvrages.length ? b : { ...b, ouvrages: [ouvrageVide(e)] }
    dRef.current = n
    setD(n); setEtat(e); setCle((x) => x + 1)
    setSim(e.simulation); setErreurSim(e.erreurSimulation)
  }

  const majD = (p: Partial<Brouillon>) => modifier((b) => ({ ...b, ...p }))
  const majCtx = (p: Partial<ContexteReleve>) => modifier((b) => ({ ...b, contexte: { ...b.contexte, ...p } }))
  const majOuvrage = (i: number, p: Partial<OuvrageUI>) => modifier((b) => ({ ...b, ouvrages: b.ouvrages.map((o, j) => (j === i ? { ...o, ...p } : o)) }))
  const majDetails = (i: number, p: Partial<DetailsOuvrage>) => modifier((b) => ({ ...b, ouvrages: b.ouvrages.map((o, j) => (j === i ? { ...o, details: { ...o.details, ...p } } : o)) }))
  const zoom = (url: string) => ouvrir({ titre: 'Photo ou croquis', corps: <img style={{ width: '100%', maxHeight: '68vh', objectFit: 'contain' }} src={url} alt="Photo ou croquis" /> })

  /** `wizard(n)` : contrôles de passage, validation des ouvrages, enregistrement de l'étape atteinte. */
  async function aller(n: number) {
    if (m.capture() || occupe) return
    const b = dRef.current
    if (n > 0 && (!b.nomComplet.trim() || !b.adresse.trim())) { toast('Complétez le nom et l’adresse du chantier.'); n = 0 }
    if (n > 1 && (!b.ouvrages.length || b.ouvrages.some((o) => !complet(o) || !o.gammeRef))) {
      if (step !== 1) toast('Vérifiez la quantité, les cotes et le produit de chaque ouvrage.')
      n = 1
    }
    if (n === 5 && !(approuve && etat.devis)) n = 4
    // Passer les ouvrages vaut validation par le commercial : les ouvrages lus par l'IA deviennent confirmés.
    if (n >= 2 && b.ouvrages.some((o) => !o.confirme)) {
      const v = { ...b, ouvrages: b.ouvrages.map((o) => ({ ...o, confirme: true })) }
      dRef.current = v
      setD(v)
    }
    if (!(await enregistrer(n >= 1 ? { etape: Math.min(n + 1, 5) } : {}))) return
    fermer()
    setStep(n)
    window.scrollTo(0, 0)
  }

  /** `next7()` ; à l'étape Fiche : calculer puis valider la fiche (crée le devis). */
  async function suivant() {
    if (m.capture()) return
    if (step < 4) return aller(step + 1)
    if (sim?.bloquants.length) { toast('Corrigez les points bloquants.'); return }
    if (approuve && etat.devis) { setStep(5); return }
    if (!(await enregistrer({ etape: 5 }))) return
    setOccupe(true)
    try {
      await appeler(`/api/releves/${id}/fiche`, { json: { action: 'calculer' } })
      const e = await appeler<Etat>(`/api/releves/${id}/fiche`, { json: { action: 'valider' } })
      setEtat(e); setSim(e.simulation); setApprouve(true); setStep(5); window.scrollTo(0, 0)
    } catch (err) { toast((err as Error).message) } finally { setOccupe(false) }
  }

  /** `saveDeal(false)` : brouillon enregistré, retour au dossier. */
  async function brouillon() {
    if (m.capture()) return
    if (!(await enregistrer())) return
    toast('Brouillon enregistré')
    if (etat.contact) actions.ouvrirDossier(etat.contact.id)
  }

  /** `parse7()` : lecture IA des notes, photos et mémo ; crée des ouvrages non confirmés. */
  async function reperer() {
    if (m.capture() || occupe) return
    const b = dRef.current
    if (!b.notes.trim() && !m.photos.length && !m.memo && !etat.releve.photos.length && !etat.releve.memo) {
      ouvrir({ titre: 'Cotes à préciser', corps: <p>Écrivez les dimensions dans les notes, par exemple 1230 × 1180 mm, ou joignez une photo ou un mémo. Vous pouvez aussi saisir les cotes dans Ouvrages.</p> })
      return
    }
    if (!(await enregistrer())) return
    setOccupe(true)
    try {
      const form = new FormData()
      form.set('notes', b.notes)
      m.photos.forEach((p) => form.append('photos', p.file))
      if (m.memo) form.set('memo', new File([m.memo.blob], 'memo.wav', { type: m.memo.blob.type || 'audio/wav' }))
      const r = await fetch(`/api/releves/${id}/analyse`, { method: 'POST', body: form })
      const json = (await r.json().catch(() => ({}))) as { analyse?: Analyse; etat?: Etat; erreur?: string }
      if (!r.ok || !json.etat || !json.analyse) { toast(json.erreur ?? 'Lecture impossible'); return }
      m.vider()
      recharger(json.etat)
      if (json.analyse.source === 'indisponible') {
        ouvrir({ titre: 'Cotes à préciser', corps: <Note>Lecture IA indisponible ({json.analyse.erreur ?? 'service'}). Vos notes, photos et mémo sont enregistrés : saisissez les cotes dans Ouvrages.</Note> })
        return
      }
      const lus = json.etat.ouvrages.filter((o) => !o.confirme)
      ouvrir({ titre: 'Cotes repérées', corps: (<>
        <Note>Lecture IA des notes, des photos et du mémo. Cotes en mm. Vérifiez le produit proposé et la quantité avant de continuer.</Note>
        {lus.length ? lus.map((o) => (
          <p key={o.id}>{gammeDe(json.etat!, o.gammeRef)?.famille ?? o.designation} · {versMm(o.largeurCm) ?? '?'} × {versMm(o.hauteurCm) ?? '?'} mm · {o.quantite || 'quantité à saisir'}</p>
        )) : <p>Aucune cote repérée. Saisissez les ouvrages à la main.</p>}
        <button type="button" className="action wide" onClick={() => void aller(1)}>Vérifier les ouvrages</button>
      </>) })
    } catch { toast('Connexion impossible. Vos saisies sont conservées dans la page.') } finally { setOccupe(false) }
  }

  async function calculerTrajet() {
    if (!(await enregistrer())) return
    setOccupe(true)
    try { recharger(await appeler<Etat>(`/api/releves/${id}/trajet`, { json: {} })) } catch (err) { toast((err as Error).message) } finally { setOccupe(false) }
  }

  /** `reject7()` puis `discard7()` : la fiche est rejetée, aucun devis n'est créé. */
  function rejeter() {
    ouvrir({ titre: 'Rejeter la fiche ?', corps: (<>
      <Note>Cette saisie sera abandonnée sans créer de devis. Le relevé déjà enregistré sera conservé.</Note>
      <button type="button" className="action outline wide" onClick={fermer}>Continuer la saisie</button>
      <button type="button" className="action wide" onClick={() => void abandonner()}>Rejeter la fiche</button>
    </>) })
  }
  async function abandonner() {
    await enregistrer()
    const commentaire = dRef.current.contexte.commentaireInterne || undefined
    try {
      if (etat.fiche?.decision !== 'EN_ATTENTE') await appeler(`/api/releves/${id}/fiche`, { json: { action: 'calculer' } })
      await appeler(`/api/releves/${id}/fiche`, { json: { action: 'rejeter', commentaire } })
      toast('Fiche rejetée · aucun devis créé')
    } catch { toast('Saisie abandonnée sans devis') }
    fermer()
    router.push('/')
  }

  async function retirerPhoto(chemin: string) {
    const e = await appeler<Etat>(`/api/releves/${id}`, { method: 'PATCH', json: { photos: etat.releve.photos.map((p) => p.chemin).filter((c) => c !== chemin) } }).catch((err) => { toast(err.message); return null })
    if (e) setEtat(e)
  }
  async function supprimerMemo() {
    const e = await appeler<Etat>(`/api/releves/${id}`, { method: 'PATCH', json: { memo: null } }).catch((err) => { toast(err.message); return null })
    if (e) setEtat(e)
  }

  const p: PropsEtape = { etat, d, sim, majD, majCtx, majOuvrage, majDetails, aller: (n) => void aller(n), zoom }
  const memoStocke = etat.releve.memo ? (JSON.parse(etat.releve.memo) as PhotoReleve) : null
  const titre = d.nomComplet.trim() ? `Relevé · ${d.nomComplet.trim()}` : 'Relevé de chantier'

  let pile: ReactNode
  if (step === 0) pile = (<>
    <Box>
      <div id="media7"><PanneauMedias m={m} stockees={etat.releve.photos} memoStocke={memoStocke} retirerStockee={(c) => void retirerPhoto(c)} supprimerMemoStocke={() => void supprimerMemo()} zoom={zoom} /></div>
      <label className="part">Notes de visite ou transcription manuelle
        <textarea rows={3} placeholder="Ex. 2 fenêtres PVC 1230 × 1180 mm" defaultValue={d.notes} onChange={(e) => majD({ notes: e.target.value })} /></label>
      <button type="button" className="link" disabled={occupe} onClick={() => void reperer()}>{occupe ? 'Lecture en cours…' : 'Repérer les cotes dans le texte →'}</button>
    </Box>
    <ClientChantier {...p} />
    <Box>
      <h2>Essayer sans saisir</h2>
      <p>Exemples fictifs. Remplace le client, le texte et les ouvrages.</p>
      <div className="pills">
        {['Deux fenêtres', 'Sur-mesure'].map((t, k) => (
          <button key={t} type="button" className="action outline" onClick={() => { modifier((b) => exemple(etat, k, b)); setCle((x) => x + 1) }}>{t}</button>
        ))}
      </div>
    </Box>
  </>)
  else if (step === 1) pile = (<>
    <ReleveJoint etat={etat} d={d} zoom={zoom} />
    {d.ouvrages.map((o, i) => (
      <Produit key={o.k} {...p} o={o} i={i} n={d.ouvrages.length} retirer={() => { modifier((b) => ({ ...b, ouvrages: b.ouvrages.filter((_, j) => j !== i) })); setCle((x) => x + 1) }} />
    ))}
    <button type="button" className="action outline" onClick={() => modifier((b) => ({ ...b, ouvrages: [...b.ouvrages, { ...ouvrageVide(etat), k: cleLocale() }] }))}>+ Ajouter un ouvrage</button>
  </>)
  else if (step === 2) pile = <Logistique {...p} calculerTrajet={() => void calculerTrajet()} occupe={occupe} />
  else if (step === 3) pile = (<>
    <Note>Confirmez les options, tarifs et performances auprès du fournisseur. Les montants des options sont saisis manuellement.</Note>
    {d.ouvrages.map((o, i) => <Options key={o.k} {...p} o={o} i={i} />)}
  </>)
  else if (step === 4) pile = (<>
    <TvaControle {...p} />
    <FicheControle {...p} rejeter={rejeter} />
    <ReleveJoint etat={etat} d={d} zoom={zoom} />
  </>)
  else pile = etat.devis ? (
    <div className="pages8">
      <iframe title={`Devis ${etat.devis.numero}`} src={`/api/devis/${etat.devis.id}/pdf`} style={{ width: '100%', height: '82vh', border: 0, display: 'block', background: 'white' }} />
    </div>
  ) : <Note>Validez la fiche pour créer le devis.</Note>

  return (
    <>
      <Entete titre={titre} sousTitre={sousTitreVisite ?? 'Les champs marqués * sont obligatoires.'} date={aujourdhui} />
      <div className="progress8">Étape {step + 1} sur 6 · {ETAPES[step]}<progress max={6} value={step + 1} /></div>
      <div className="steps">
        {ETAPES.map((t, i) => (
          <button key={t} type="button" className={step === i ? 'live' : ''} onClick={() => void aller(i)}><em>0{i + 1}</em>{t}</button>
        ))}
      </div>
      <div className="builder">
        <div className="stack" key={cle}>{pile}</div>
        <section className="card pad bill" id="bill">
          <Resume step={step} d={d} sim={sim} erreur={erreurSim} etat={etat} occupe={occupe}
            suivant={() => void suivant()} brouillon={() => void brouillon()} retour={() => void aller(step - 1)}
            message={() => etat.devis && actions.preparerMessage(etat.devis.id)} />
        </section>
      </div>
    </>
  )
}

/** `updateBill()` : résumé chiffré, montants calculés par le serveur. */
function Resume({ step, d, sim, erreur, etat, occupe, suivant, brouillon, retour, message }: {
  step: number; d: Brouillon; sim: Simulation | null; erreur: string | null; etat: Etat; occupe: boolean
  suivant: () => void; brouillon: () => void; retour: () => void; message: () => void
}) {
  const enregistrerBtn = (t = 'Enregistrer le brouillon') => <button type="button" className="action outline" onClick={brouillon}>{t}</button>
  if (step === 5 && etat.devis) {
    const indicatif = !!(etat.fiche?.resultat as unknown as Simulation | undefined)?.indicatif
    return (<>
      <h2>{etat.devis.numero}</h2>
      <p>Vérifiez les pages avant de préparer le message.</p>
      <button type="button" className="action outline" onClick={() => { window.location.href = `/api/devis/${etat.devis!.id}/pdf?telecharger` }}>Télécharger le PDF</button>
      <button type="button" className="action" onClick={message}>{indicatif ? 'Préparer un envoi indicatif' : 'Préparer le message'}</button>
      {enregistrerBtn()}
      <button type="button" className="link" onClick={retour}>Retour à la fiche</button>
    </>)
  }
  if (step === 0) return (<>
    <h2>Relevé de visite</h2>
    <p>1. Notez les mesures ou joignez vos fichiers.</p>
    <p>2. Vérifiez chaque ouvrage et le temps de pose.</p>
    <p>3. Contrôlez la fiche, puis les options et le devis.</p>
    <button type="button" className="action dark" onClick={suivant}>Vérifier les ouvrages <Icone i={8} /></button>
    {enregistrerBtn()}
  </>)
  if (step === 1 && d.ouvrages.some((o) => !complet(o))) return (<>
    <Note>Quantité et cotes requises avant le chiffrage.</Note>
    {enregistrerBtn()}
    <button type="button" className="link" onClick={retour}>Retour</button>
  </>)
  if (!sim) return (<>
    {erreur ? <Erreur>{erreur}</Erreur> : <p>Calcul en cours…</p>}
    {enregistrerBtn()}
    <button type="button" className="link" onClick={retour}>Retour</button>
  </>)
  return (<>
    <small>Total TTC {sim.indicatif ? 'estimatif' : ''}</small>
    <strong>{money2(sim.totalTtcCents)}</strong>
    <div className="breakdown">
      {sim.detail.map((l, k) => <Pair key={k} a={l.libelle} b={money2(l.montantCents)} />)}
      <div className="part"><Pair a="Total HT" b={money2(sim.totalHtCents)} /><Pair a="TVA" b={money2(sim.totalTvaCents)} /></div>
    </div>
    <Note>{fmt8(Math.round(sim.nbJours * 100) / 100)} j · {plural8(sim.allersRetours, 'aller-retour')} · {plural8(sim.nbVehicules, 'véhicule')}</Note>
    {erreur && <Erreur>{erreur}</Erreur>}
    {step >= 3 && (<>
      {sim.bloquants.map((e) => <Note key={e} c="danger">Bloquant · {e}</Note>)}
      {sim.indicatif && <Note>Prix sur mesure à confirmer : une demande de prix part au fournisseur à la validation de la fiche.</Note>}
    </>)}
    {step < 5 && <button type="button" className="action dark" disabled={occupe} onClick={suivant}>{occupe && step === 4 ? 'Validation…' : SUIVANTE[step]} <Icone i={8} /></button>}
    {enregistrerBtn(sim.indicatif && step === 3 ? 'Garder en attente' : 'Enregistrer le brouillon')}
    {step > 0 && <button type="button" className="link" onClick={retour}>Retour</button>}
  </>)
}
