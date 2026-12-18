'use client'
/* Notes de terrain : `mediaPanel`, `record7`/`stop7`/`import7`, `addPhotos`, `zoom7` de la maquette. */
import { useCallback, useEffect, useRef, useState } from 'react'
import type { PhotoReleve } from '@/lib/releve-service'
import { Icone, Pill } from '../ui'
import { MAX_PHOTOS } from './modele'
import { versWav } from './wav'

const DUREE_MAX = 300
const temps = (n: number) => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`
export const urlFichier = (p: PhotoReleve) => `/api/fichiers/${p.chemin}`

export interface PhotoLocale { file: File; url: string }
export interface MemoLocal { blob: Blob; url: string; nom: string; secondes: number }

/** État des pièces jointes pas encore envoyées, et de la capture audio. */
export function useMedias(toast: (t: string) => void) {
  const [photos, setPhotos] = useState<PhotoLocale[]>([])
  const [memo, setMemo] = useState<MemoLocal | null>(null)
  const [enregistrement, setEnregistrement] = useState(false)
  const [preparation, setPreparation] = useState(false)
  const [secondes, setSecondes] = useState(0)
  const recorder = useRef<MediaRecorder | null>(null)

  const occupe = enregistrement || preparation
  /** `mediaBusy()` */
  const capture = useCallback(() => {
    if (recorder.current || preparation) { toast('Terminez la capture audio avant de continuer.'); return true }
    return false
  }, [preparation, toast])

  function stop() { if (recorder.current?.state === 'recording') recorder.current.stop() }
  useEffect(() => { window.addEventListener('pagehide', stop); return () => window.removeEventListener('pagehide', stop) }, [])

  async function enregistrer() {
    if (occupe || memo) return
    setPreparation(true)
    let flux: MediaStream | undefined
    try {
      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) throw new Error()
      flux = await navigator.mediaDevices.getUserMedia({ audio: true })
      const r = new MediaRecorder(flux)
      const morceaux: Blob[] = []
      const debut = Date.now()
      const f = flux
      const minuteur = setInterval(() => {
        const n = Math.floor((Date.now() - debut) / 1000)
        setSecondes(n)
        if (n >= DUREE_MAX) stop()
      }, 250)
      r.ondataavailable = (e) => { if (e.data.size) morceaux.push(e.data) }
      r.onstop = async () => {
        clearInterval(minuteur); f.getTracks().forEach((t) => t.stop()); recorder.current = null; setEnregistrement(false)
        if (!morceaux.length) { toast('Aucun son enregistré. Réessayez ou importez un fichier.'); return }
        setPreparation(true)
        const brut = new Blob(morceaux, { type: r.mimeType || morceaux[0].type })
        const blob = await versWav(brut).catch(() => brut)
        setMemo({ blob, url: URL.createObjectURL(blob), nom: 'Mémo de visite', secondes: Math.min(DUREE_MAX, Math.ceil((Date.now() - debut) / 1000)) })
        setPreparation(false)
      }
      r.start(); recorder.current = r; setSecondes(0); setEnregistrement(true)
    } catch {
      flux?.getTracks().forEach((t) => t.stop())
      toast('Micro indisponible. Autorisez le micro ou importez un fichier audio.')
    } finally { setPreparation(false) }
  }

  function importer(f: File | undefined) {
    if (!f || capture()) return
    const url = URL.createObjectURL(f)
    const lecteur = new Audio()
    let fait = false
    setPreparation(true)
    const finir = async (ok: boolean) => {
      if (fait) return
      fait = true
      if (ok) {
        const blob = await versWav(f).catch(() => f)
        setMemo({ blob, url, nom: f.name, secondes: Math.ceil(lecteur.duration) })
      } else { URL.revokeObjectURL(url); toast('Audio illisible ou trop long. Choisissez un mémo de 5 minutes maximum.') }
      setPreparation(false)
    }
    lecteur.onloadedmetadata = () => void finir(Number.isFinite(lecteur.duration) && lecteur.duration > 0 && lecteur.duration <= DUREE_MAX)
    lecteur.onerror = () => void finir(false)
    lecteur.src = url
    setTimeout(() => void finir(false), 12000)
  }

  async function ajouterPhotos(files: FileList | null, dejaStockees: number) {
    const ajout: PhotoLocale[] = []
    for (const f of Array.from(files ?? [])) {
      if (dejaStockees + photos.length + ajout.length >= MAX_PHOTOS) { toast('Limite de dix images atteinte.'); break }
      if (!f.type.startsWith('image/') || f.type.includes('svg')) { toast('Choisissez une photo JPEG, PNG ou WebP.'); continue }
      const url = URL.createObjectURL(f)
      const img = new Image()
      img.src = url
      try { await img.decode(); ajout.push({ file: f, url }) } catch { URL.revokeObjectURL(url); toast('Image illisible. Essayez un JPEG.') }
    }
    if (ajout.length) setPhotos((p) => [...p, ...ajout].slice(0, MAX_PHOTOS))
  }

  function vider() { setPhotos([]); setMemo(null) }

  return { photos, setPhotos, memo, setMemo, enregistrement, preparation, secondes, capture, enregistrer, stop, importer, ajouterPhotos, vider }
}
export type Medias = ReturnType<typeof useMedias>

const iconePhoto = <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M3 6h4l2-3h6l2 3h4v15H3Z" /><circle cx="12" cy="13" r="4" /></svg>
const iconeMicro = <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><rect x="9" y="2" width="6" height="13" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v4M8 22h8" /></svg>

/** `mediaPanel()` */
export function PanneauMedias({ m, stockees, memoStocke, retirerStockee, supprimerMemoStocke, zoom }: {
  m: Medias
  stockees: PhotoReleve[]
  memoStocke: PhotoReleve | null
  retirerStockee: (chemin: string) => void
  supprimerMemoStocke: () => void
  zoom: (url: string) => void
}) {
  const total = stockees.length + m.photos.length
  return (
    <>
      <div className="between"><h2>Notes de terrain</h2></div>
      <p>Joignez un mémo et jusqu’à dix photos ou croquis. Utilisez des exemples fictifs.</p>
      <div className="capture7">
        <div className="between"><b>Mémo vocal</b><small>5 min max.</small></div>
        {m.memo ? (
          <><audio controls src={m.memo.url} /><div className="between"><small>{m.memo.nom} · {temps(m.memo.secondes)}</small>
            <button type="button" className="link" onClick={() => { URL.revokeObjectURL(m.memo!.url); m.setMemo(null) }}>Supprimer</button></div></>
        ) : memoStocke ? (
          <><audio controls src={urlFichier(memoStocke)} /><div className="between"><small>{memoStocke.nom} · joint au relevé</small>
            <button type="button" className="link" onClick={supprimerMemoStocke}>Supprimer</button></div></>
        ) : m.enregistrement ? (
          <button type="button" className="action wide rec7" onClick={m.stop}>■ Arrêter · <span id="timer7">{temps(m.secondes)}</span></button>
        ) : m.preparation ? (
          <p>Préparation du mémo…</p>
        ) : (
          <div className="tools7">
            <button type="button" className="action dark" onClick={() => void m.enregistrer()}>{iconeMicro} Enregistrer</button>
            <label className="action outline">Importer l’audio<input type="file" accept="audio/*,.m4a,.webm" onChange={(e) => { m.importer(e.target.files?.[0]); e.target.value = '' }} /></label>
          </div>
        )}
      </div>
      <div className="capture7">
        <div className="between"><b>Photos et croquis</b><Pill>{total} / 10</Pill></div>
        <div className="shots7">
          {stockees.map((p, j) => (
            <div key={p.chemin}>
              <button type="button" className="thumb7" onClick={() => zoom(urlFichier(p))}><img src={urlFichier(p)} alt={`Agrandir le document ${j + 1}`} /></button>
              <button type="button" className="link" onClick={() => retirerStockee(p.chemin)}>Retirer</button>
            </div>
          ))}
          {m.photos.map((p, j) => (
            <div key={p.url}>
              <button type="button" className="thumb7" onClick={() => zoom(p.url)}><img src={p.url} alt={`Agrandir le document ${stockees.length + j + 1}`} /></button>
              <button type="button" className="link" onClick={() => { URL.revokeObjectURL(p.url); m.setPhotos((x) => x.filter((y) => y !== p)) }}>Retirer</button>
            </div>
          ))}
        </div>
        {total < MAX_PHOTOS && (
          <div className="tools7">
            <label className="action outline">{iconePhoto} Photo<input type="file" accept="image/*" capture="environment" onChange={(e) => { void m.ajouterPhotos(e.target.files, stockees.length); e.target.value = '' }} /></label>
            <label className="action outline"><Icone i={7} /> Importer<input type="file" multiple accept="image/*" onChange={(e) => { void m.ajouterPhotos(e.target.files, stockees.length); e.target.value = '' }} /></label>
          </div>
        )}
      </div>
      {/* Phrase de la maquette « Transcription et lecture IA non connectées » remplacée : ici la lecture IA est branchée. */}
      <small>Les photos et le mémo sont joints au relevé quand vous repérez les cotes. La lecture IA propose des ouvrages à vérifier ; aucun montant n’est calculé par l’IA.</small>
    </>
  )
}
