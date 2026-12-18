'use client'
/* Fenêtre « Transférer des contacts » : fonctions `transfer`, `switchMode`, `selectAll` et `scheduleMove` de la maquette. */
import { usePathname, useRouter } from 'next/navigation'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { appeler, useCoque } from '../coque'
import { Note } from '../ui'

interface Preparation {
  titulaire: { id: string; prenom: string }
  candidats: { id: string; prenom: string }[]
  contacts: { id: string; nom: string; delegue: boolean }[]
  selection: string[]
  aujourdHui: string
  finParDefaut: string
}

/** Ouvre la fenêtre pour un titulaire (`transfer(src)`) ou un contact (`transfer(src, key)`). */
export function useOuvrirTransfert() {
  const { ouvrir } = useCoque()
  return useCallback((cible: { titulaireId?: string; contactId?: string }) => {
    ouvrir({ titre: 'Transférer des contacts', corps: <FenetreTransfert key={`${cible.titulaireId}-${cible.contactId}-${Date.now()}`} {...cible} /> })
  }, [ouvrir])
}

function FenetreTransfert({ titulaireId, contactId }: { titulaireId?: string; contactId?: string }) {
  const { toast, fermer, rafraichir } = useCoque()
  const router = useRouter()
  const chemin = usePathname()
  const [prep, setPrep] = useState<Preparation | null>(null)
  const [erreurChargement, setErreurChargement] = useState<string | null>(null)
  const [cle, setCle] = useState<string | null>(contactId ?? null)
  const [destination, setDestination] = useState('')
  const [definitif, setDefinitif] = useState(false)
  const [debut, setDebut] = useState('')
  const [fin, setFin] = useState('')
  const [coches, setCoches] = useState<Set<string>>(new Set())
  const [err, setErr] = useState('')
  const [occupe, setOccupe] = useState(false)

  useEffect(() => {
    const q = contactId ? `contact=${encodeURIComponent(contactId)}` : titulaireId ? `titulaire=${encodeURIComponent(titulaireId)}` : ''
    appeler<Preparation>(`/api/equipe/transfert?${q}`).then((p) => {
      setPrep(p); setDestination(p.candidats[0]?.id ?? ''); setDebut(p.aujourdHui); setFin(p.finParDefaut); setCoches(new Set(p.selection))
    }).catch((e: Error) => setErreurChargement(e.message))
  }, [titulaireId, contactId])

  if (erreurChargement) return <p role="alert" style={{ color: '#ad3300' }}>{erreurChargement}</p>
  if (!prep) return <p>Chargement…</p>

  const libres = prep.contacts.filter((c) => !c.delegue)
  // Remplacement temporaire : tout le portefeuille, cases cochées et figées. Transfert définitif : contacts cochés.
  const visibles = definitif && cle ? prep.contacts.filter((c) => c.id === cle) : prep.contacts
  const estCoche = (id: string) => (definitif ? coches.has(id) : true)
  const toutCoche = libres.length > 0 && libres.every((c) => coches.has(c.id))

  const toutSelectionner = () => setCoches(toutCoche ? new Set() : new Set(libres.map((c) => c.id)))

  async function valider(e: FormEvent) {
    e.preventDefault()
    if (!prep) return
    const ids = definitif ? [...coches].filter((id) => libres.some((c) => c.id === id)) : prep.contacts.map((c) => c.id)
    if (!ids.length) return setErr('Sélectionnez au moins un contact.')
    if (!definitif && (!debut || !fin || debut < prep.aujourdHui || fin < debut)) return setErr('Vérifiez les dates du remplacement.')
    setErr(''); setOccupe(true)
    try {
      await appeler('/api/transferts', { json: definitif
        ? { deUserId: prep.titulaire.id, versUserId: destination, definitif: true, contactIds: ids }
        : { deUserId: prep.titulaire.id, versUserId: destination, debut, fin } })
      fermer(); toast('Transfert enregistré')
      if (chemin.startsWith('/compte') || chemin.startsWith('/equipe')) rafraichir()
      else router.push('/compte')
    } catch (x) {
      setErr((x as Error).message)
    } finally { setOccupe(false) }
  }

  return (
    <form id="handoff" onSubmit={valider}>
      <p>Titulaire · {prep.titulaire.prenom}</p>
      <label>Confier à<select id="destination" value={destination} onChange={(e) => setDestination(e.target.value)}>
        {prep.candidats.map((u) => <option key={u.id} value={u.id}>{u.prenom}</option>)}
      </select></label>
      <label>Type de transfert<select id="mode" value={definitif ? 1 : 0} onChange={(e) => { setDefinitif(e.target.value === '1'); setErr('') }}>
        <option value={0}>Remplacement temporaire</option><option value={1}>Transfert définitif</option>
      </select></label>
      <div className="form part" id="period" hidden={definitif}>
        <label>Début<input id="fromDate" type="date" required={!definitif} min={prep.aujourdHui} value={debut} onChange={(e) => setDebut(e.target.value)} /></label>
        <label>Fin incluse<input id="toDate" type="date" required={!definitif} min={prep.aujourdHui} value={fin} onChange={(e) => setFin(e.target.value)} /></label>
      </div>
      <div id="notice">
        <Note>{definitif
          ? 'Transfert immédiat sans retour automatique.'
          : 'Le remplacement porte sur tout le portefeuille. Les accès changent dès le premier jour et reviennent après la date de fin.'}</Note>
      </div>
      <div className="between part">
        <h3>Contacts</h3>
        {definitif && cle
          ? <button type="button" className="link" onClick={() => setCle(null)}>Voir tous les contacts</button>
          : <button type="button" className="link" disabled={!definitif} onClick={toutSelectionner}>{definitif && toutCoche ? 'Tout désélectionner' : 'Tout sélectionner'}</button>}
      </div>
      <div className="choices">
        {visibles.map((c) => c.delegue ? <p key={c.id}>Contact déjà délégué</p> : (
          <label key={c.id} className="check">
            <input type="checkbox" name="pickKey" value={c.id} checked={estCoche(c.id)} disabled={!definitif}
              onChange={(e) => setCoches((s) => { const n = new Set(s); if (e.target.checked) n.add(c.id); else n.delete(c.id); return n })} />{c.nom}
          </label>
        ))}
        {!visibles.length && <p>Aucun contact dans ce portefeuille.</p>}
      </div>
      <p role="alert" id="err" style={{ color: '#ad3300' }}>{err}</p>
      <button className="action wide" id="submitMove" disabled={occupe}>{definitif ? 'Confirmer le transfert définitif' : 'Valider le remplacement'}</button>
    </form>
  )
}
