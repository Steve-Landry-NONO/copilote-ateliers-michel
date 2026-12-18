'use client'
/* Coque V9 : aside#side, header#bar, article#view, dialog#pop, .navBottom#bottom, .toast#msg (fonction `shell` de la maquette). */
import { usePathname, useRouter } from 'next/navigation'
import { createContext, Fragment, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { Icone } from './ui'

/** Appel d'API JSON ; renvoie le corps ou lève une Error portant le message métier. */
export async function appeler<T = Record<string, unknown>>(url: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const { json, ...reste } = init ?? {}
  const r = await fetch(url, json === undefined ? reste : { ...reste, method: reste.method ?? 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(json) })
  const corps = (await r.json().catch(() => ({}))) as T & { erreur?: string }
  if (!r.ok) throw new Error(corps.erreur ?? 'Erreur inattendue')
  return corps
}

interface Fenetre { titre: ReactNode; corps: ReactNode; classe?: string }
interface Coque {
  toast: (t: string) => void
  /** `modal(t, b)` : ouvre la fenêtre unique #pop (classe `drawer8` pour le panneau dossier, `reader8` pour la lecture du devis). */
  ouvrir: (f: Fenetre) => void
  fermer: () => void
  /** `refresh()` : recharge les données de l'écran. */
  rafraichir: () => void
  utilisateur: { id: string; prenom: string; admin: boolean }
  /** Points d'extension posés par les écrans (panneau dossier, fiche visite, nouveau contact, planification). */
  actions: ActionsGlobales
  enregistrer: (a: Partial<ActionsGlobales>) => void
  /** `brief()` : rappels du matin. */
  brief: () => void
}
export interface ActionsGlobales {
  /** `detail(j)` : panneau dossier (drawer8). Écran dossier. */
  ouvrirDossier: (contactId: string) => void
  /** `mail(j)` : relire le message d'envoi du devis. Écran dossier. */
  preparerMessage: (devisId: string) => void
  /** `supplier8(i)` : fiche fournisseur. Écran dossier. */
  ouvrirFournisseur: (fournisseurId: string) => void
  /** `visitDialog(j)` : fiche d'un contact sans devis. Écran agenda. */
  ouvrirVisite: (contactId: string) => void
  /** `newLead()` / `contactForm8(-1)`. Écran agenda. */
  nouveauContact: () => void
  /** `contactForm8(k)`. Écran agenda. */
  modifierContact: (contactId: string) => void
  /** `planner8(j)`. Écran agenda. */
  planifier: (contactId?: string) => void
  /** `transfer(src, key)` : transférer un contact. Écran équipe. */
  transferer: (contactId: string) => void
}
const RIEN = () => {}

const Ctx = createContext<Coque | null>(null)
export function useCoque(): Coque {
  const c = useContext(Ctx)
  if (!c) throw new Error('useCoque hors de la coque')
  return c
}

const NOMS = ['Ma journée', 'Agenda', 'Dossiers', 'Relances', 'Prix fournisseurs', 'Performances', 'Fournisseurs', 'Paramètres', 'Compte et absences', 'Équipe']
const CHEMINS = ['/', '/agenda', '/dossiers', '/relances', '/prix-fournisseurs', '/performances', '/fournisseurs', '/parametres', '/compte', '/equipe']
const NAV_ICONES = [0, 1, 2, 3, 4, 13, 4, 5, 14, 15]

export function indexPage(chemin: string): number {
  if (chemin.startsWith('/releve')) return -1
  const i = CHEMINS.findIndex((c, j) => (j === 0 ? chemin === '/' : chemin.startsWith(c)))
  return i < 0 ? 0 : i
}

export function CoqueV9({ utilisateur, badges, deconnexion, nouveauReleve, children }: {
  utilisateur: { id: string; prenom: string; admin: boolean }
  badges: { relances: number; prix: number }
  deconnexion: () => Promise<void>
  nouveauReleve: (f: FormData) => Promise<void>
  children: ReactNode
}) {
  const router = useRouter()
  const chemin = usePathname()
  const i = indexPage(chemin)
  const [menuOuvert, setMenuOuvert] = useState(false)
  const [fenetre, setFenetre] = useState<Fenetre | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const minuteur = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const pop = useRef<HTMLDialogElement>(null)
  const [actions, setActions] = useState<ActionsGlobales>({ ouvrirDossier: RIEN, preparerMessage: RIEN, ouvrirFournisseur: RIEN, ouvrirVisite: RIEN, nouveauContact: RIEN, modifierContact: RIEN, planifier: RIEN, transferer: RIEN })

  const toast = useCallback((t: string) => {
    clearTimeout(minuteur.current); setMessage(t)
    minuteur.current = setTimeout(() => setMessage(null), 3200)
  }, [])
  const ouvrir = useCallback((f: Fenetre) => setFenetre(f), [])
  const fermer = useCallback(() => setFenetre(null), [])
  const rafraichir = useCallback(() => router.refresh(), [router])
  const enregistrer = useCallback((a: Partial<ActionsGlobales>) => setActions((x) => ({ ...x, ...a })), [])

  useEffect(() => {
    const d = pop.current
    if (!d) return
    if (fenetre && !d.open) { d.showModal(); d.scrollTop = 0 }
    if (!fenetre && d.open) d.close()
  }, [fenetre])

  const rechercher = useCallback(() => ouvrir({ titre: 'Recherche', corps: <Recherche /> }), [ouvrir])
  const brief = useCallback(() => ouvrir({ titre: 'Brief du matin', corps: <Brief /> }), [ouvrir])

  useEffect(() => {
    const touche = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); rechercher() }
      if (e.key === 'Escape') setMenuOuvert(false)
    }
    const clic = (e: MouseEvent) => { if (!(e.target as HTMLElement).closest('aside,.menu')) setMenuOuvert(false) }
    document.addEventListener('keydown', touche); document.addEventListener('click', clic)
    return () => { document.removeEventListener('keydown', touche); document.removeEventListener('click', clic) }
  }, [rechercher])

  useEffect(() => { document.title = `${i < 0 ? 'Nouveau relevé' : NOMS[i]} · Ateliers Michel`; setFenetre(null) }, [i, chemin])

  // Menu : l'entrée cliquée s'active tout de suite (l'écran suit, avec son squelette de chargement).
  const [cible, setCible] = useState<{ depuis: string; j: number } | null>(null)
  const actif = cible && cible.depuis === chemin ? cible.j : i
  const aller = (j: number) => { setCible({ depuis: chemin, j }); router.push(CHEMINS[j]) }
  useEffect(() => { for (const c of CHEMINS) router.prefetch(c) }, [router])
  const releve = () => { void nouveauReleve(new FormData()) }

  return (
    <Ctx.Provider value={{ toast, ouvrir, fermer, rafraichir, utilisateur, actions, enregistrer, brief }}>
      <aside id="side" className={menuOuvert ? 'open' : ''}>
        <img src="/logo-v9.svg" alt="Ateliers Michel" />
        <nav id="nav">
          {NOMS.map((t, j) => {
            if (!utilisateur.admin && [6, 7, 9].includes(j)) return null
            return (
              <Fragment key={t}>
                {j === 0 && <b>Mon espace</b>}{j === 4 && <b>Pilotage</b>}{j === 6 && <b>Entreprise</b>}
                <button type="button" className={j === actif || (actif < 0 && j === 2) ? 'active' : ''} onClick={() => aller(j)}>
                  <Icone i={NAV_ICONES[j]} />{t}{[3, 4].includes(j) && <span className="badge">{j === 3 ? badges.relances : badges.prix}</span>}
                </button>
              </Fragment>
            )
          })}
        </nav>
        <div className="user">
          <div className="avatar">{utilisateur.prenom[0]}</div>
          <div><b>{utilisateur.prenom}</b><br /><form action={deconnexion} style={{ display: 'inline' }}><button className="link">Déconnexion</button></form></div>
        </div>
      </aside>
      <main>
        <header id="bar">
          <button className="menu" aria-label="Menu" onClick={(e) => { e.stopPropagation(); setMenuOuvert(true) }}><Icone i={10} z={21} /></button>
          <img src="/logo-v9.svg" alt="Ateliers Michel" />
          <button type="button" className="search flex" onClick={rechercher}><Icone i={6} /><span>Rechercher un client, un devis…</span><span className="key">Ctrl K</span></button>
          <div className="grow" />
          <div className="demo">Mode démo</div>
          <button type="button" className="bell" onClick={brief} aria-label="Brief du matin"><Icone i={3} z={21} /><i className="dot" /></button>
          <button type="button" className="action" onClick={releve}><Icone i={7} />Nouveau relevé</button>
        </header>
        <article id="view">{children}</article>
      </main>
      <dialog id="pop" ref={pop} className={fenetre?.classe ?? ''} onClose={() => setFenetre(null)}>
        {fenetre && <><h2>{fenetre.titre}<button onClick={fermer} aria-label="Fermer">×</button></h2>{fenetre.corps}</>}
      </dialog>
      <div className="navBottom" id="bottom">
        {['Ma journée', 'Agenda', 'Nouveau relevé', 'Dossiers', 'Relances'].map((t, j) => (
          <button key={t} type="button" className={[0, 1, -1, 2, 3][j] === actif ? 'live' : ''} onClick={() => (j === 2 ? releve() : aller([0, 1, 0, 2, 3][j]))}>
            <Icone i={[0, 1, 7, 2, 3][j]} z={20} />{t}
          </button>
        ))}
      </div>
      <div className="toast" id="msg" hidden={!message}>{message}</div>
    </Ctx.Provider>
  )
}

interface ResultatRecherche { type: 'client' | 'devis'; libelle: string; detail: string; contactId: string }

/** `searchBox()` / `results()` */
function Recherche() {
  const { actions } = useCoque()
  const [q, setQ] = useState('')
  const [res, setRes] = useState<ResultatRecherche[] | null>(null)
  useEffect(() => {
    const t = setTimeout(() => {
      appeler<{ resultats: ResultatRecherche[] }>(`/api/recherche?q=${encodeURIComponent(q)}`).then((r) => setRes(r.resultats)).catch(() => setRes([]))
    }, 150)
    return () => clearTimeout(t)
  }, [q])
  return (
    <>
      <input id="query" autoFocus placeholder="Client, ville, numéro…" value={q} onChange={(e) => setQ(e.target.value)} />
      <div id="results">
        {res && (res.length ? res.map((r, k) => (
          <button key={k} type="button" className="visit" onClick={() => (r.type === 'client' ? actions.ouvrirVisite : actions.ouvrirDossier)(r.contactId)}>
            <div className="grow"><b>{r.libelle}</b><small>{r.detail}</small></div><Icone i={8} />
          </button>
        )) : 'Aucun résultat')}
      </div>
    </>
  )
}

interface ElementBrief { contactId: string; nom: string; detail: string; pastille?: { texte: string; c: number } }
interface SectionBrief { titre: string; sousTitre?: string; elements: ElementBrief[]; vide?: string }

/** `brief()` : rappels du matin. */
function Brief() {
  const { actions } = useCoque()
  const [sections, setSections] = useState<SectionBrief[] | null>(null)
  useEffect(() => { appeler<{ sections: SectionBrief[] }>('/api/brief').then((r) => setSections(r.sections)).catch(() => setSections([])) }, [])
  if (!sections) return <p>Chargement…</p>
  return (
    <>
      {sections.map((s) => (
        <div key={s.titre}>
          <h3 className="part">{s.titre}</h3>
          {s.sousTitre && <small>{s.sousTitre}</small>}
          {s.elements.length ? s.elements.map((e, k) => (
            <button key={k} type="button" className="visit" onClick={() => actions.ouvrirDossier(e.contactId)}>
              <span className="grow"><b>{e.nom}</b><small>{e.detail}</small></span>
              {e.pastille ? <span className={`tag t${e.pastille.c}`}>{e.pastille.texte}</span> : <Icone i={8} />}
            </button>
          )) : s.vide ? <p>{s.vide}</p> : <small>Rien en attente</small>}
        </div>
      ))}
    </>
  )
}
