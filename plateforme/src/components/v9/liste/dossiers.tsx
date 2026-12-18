/* Liste et Kanban des dossiers : fonctions `scopeBar`, `ownership`, `line6`, `list`, `priceTag` de la maquette (rendu serveur). */
import { ETAPES, FILTRES, type Dossier, type FiltreDossiers, type Responsabilite } from '@/lib/dossiers'
import { frDate, money2, Pill } from '../ui'
import { Clic } from './clic'

/** Construit une adresse en gardant la portée (`responsable`) et la vue. */
export function adresse(chemin: string, p: { responsable?: string; filtre?: FiltreDossiers; vue?: string }) {
  const q = new URLSearchParams()
  if (p.responsable) q.set('responsable', p.responsable)
  if (p.filtre && p.filtre !== 'tous') q.set('filtre', p.filtre)
  if (p.vue) q.set('vue', p.vue)
  const s = q.toString()
  return s ? `${chemin}?${s}` : chemin
}

/** `scopeBar()` : réservé à Bruno (administrateur). */
export function BarrePortee({ chemin, moi, equipe, responsable, filtre, vue }: {
  chemin: string
  moi: { id: string; prenom: string }
  equipe: { id: string; prenom: string }[]
  responsable?: string
  filtre?: FiltreDossiers
  vue?: string
}) {
  const choix = [
    { id: undefined, t: 'Toute l’équipe' },
    { id: moi.id, t: `Mes dossiers · ${moi.prenom}` },
    ...equipe.filter((u) => u.id !== moi.id).map((u) => ({ id: u.id, t: u.prenom })),
  ]
  return (
    <div className="scope6"><small>Responsable actuel</small><div className="tabs">
      {choix.map((c) => (
        <Clic key={c.t} href={adresse(chemin, { responsable: c.id, filtre, vue })} className={responsable === c.id ? 'chosen' : ''}>{c.t}</Clic>
      ))}
    </div></div>
  )
}

/** `ownership(d)` */
export function Responsable({ r }: { r: Responsabilite }) {
  if (!r.remplacement) return <b>{r.titulaire}</b>
  return <><b>{r.actuel} · remplacement</b><small>Titulaire · {r.titulaire}<br />Retour le {r.retourLe ? frDate(r.retourLe) : ''}</small></>
}

/** `priceTag(d)` */
function EtiquettePrix({ d }: { d: Dossier }) {
  return d.prix ? <Pill c={d.prix.c}>{d.prix.texte}</Pill> : null
}

/** `line6(d, card)` ; `doublon` = la maquette répète le responsable quand un remplaçant tient le dossier (vue commerciale ou portée choisie). */
export function Ligne({ d, carte = false, doublon }: { d: Dossier; carte?: boolean; doublon: boolean }) {
  return (
    <Clic dossier={{ contactId: d.contactId, aDevis: d.aDevis }} className={carte ? 'ticket6' : 'line6'}>
      <span><b>{d.nom}</b><small>{d.ville}{d.aDevis ? ` · ${d.numero}` : ''}</small></span>
      <span><Responsable r={d.responsabilite} /></span>
      <span>
        {doublon && d.responsabilite.remplacement && <Responsable r={d.responsabilite} />}
        {!carte && <Pill c={d.etapeCouleur}>{d.etapeLibelle}</Pill>}
        {d.aDevis && <EtiquettePrix d={d} />}
      </span>
      <span className={`next6 ${d.aRelancer ? 'late8' : ''}`}>{d.prochaineAction}</span>
      {d.aDevis ? <b>{money2(d.totalTtcCents ?? 0)}</b> : carte ? <span /> : <small>Sans devis</small>}
    </Clic>
  )
}

/** `list(f)` pour « Ma journée » (page 0) et « Dossiers » (page 2). */
export function ListeDossiers({ page, dossiers, filtre, kanban, responsable, doublon }: {
  page: 0 | 2
  dossiers: Dossier[]
  filtre: FiltreDossiers
  kanban: boolean
  responsable?: string
  doublon: boolean
}) {
  const chemin = page === 0 ? '/' : '/dossiers'
  const vue = page === 2 && kanban ? 'kanban' : undefined
  const enKanban = page === 2 && kanban
  return (
    <div id="listing">
      <section className="list card">
        <div className="between top6">
          <h2>{page === 0 ? 'Suivi des dossiers' : 'Dossiers'} · {dossiers.length}</h2>
          <div className="pills">
            {page === 0
              ? <Clic href={adresse('/dossiers', { responsable, vue: 'kanban' })} className="link">Voir le pipeline →</Clic>
              : <>
                <Clic contact className="action">+ Contact</Clic>
                <span className="sep8" />
                <Clic href={adresse(chemin, { responsable, filtre })} className={!kanban ? 'action dark' : 'action outline'}>Liste</Clic>
                <Clic href={adresse(chemin, { responsable, filtre, vue: 'kanban' })} className={kanban ? 'action dark' : 'action outline'}>Kanban</Clic>
              </>}
          </div>
        </div>
        <div className="tabs">
          {FILTRES.map((f) => <Clic key={f.cle} href={adresse(chemin, { responsable, filtre: f.cle, vue })} className={f.cle === filtre ? 'chosen' : ''}>{f.libelle}</Clic>)}
        </div>
        {!dossiers.length ? <p className="pad">Aucun dossier dans cette sélection.</p>
          : enKanban ? (
            <>
              <small>Faites défiler horizontalement pour parcourir les étapes.</small>
              <div className="board6">
                {ETAPES.map((e, i) => {
                  const groupe = dossiers.filter((d) => d.etapeIndex === i)
                  if (!groupe.length) return null
                  return (
                    <section key={e.cle}>
                      <div className="between"><b>{e.libelle}</b><Pill>{groupe.length}</Pill></div>
                      {(() => { const total = groupe.reduce((t, d) => t + (d.totalTtcCents ?? 0), 0); return <p className={total ? '' : 'vide8'}>{total ? money2(total) : 'Pas encore chiffré'}</p> })()}
                      {groupe.map((d) => <Ligne key={d.contactId} d={d} carte doublon={doublon} />)}
                    </section>
                  )
                })}
              </div>
            </>
          ) : (
            <>
              <div className="line6 title6"><span>Client</span><span>Responsable</span><span>Étape</span><span>Prochaine action</span><span>Total TTC</span></div>
              {(page === 0 ? dossiers.slice(0, 6) : dossiers).map((d) => <Ligne key={d.contactId} d={d} doublon={doublon} />)}
            </>
          )}
      </section>
    </div>
  )
}

/** Lecture des paramètres d'adresse communs (`?responsable=`, `?filtre=`, `?vue=`). */
export function lireParametres(sp: Record<string, string | string[] | undefined>, admin: boolean) {
  const un = (k: string) => (typeof sp[k] === 'string' ? (sp[k] as string) : undefined)
  const filtre = FILTRES.find((f) => f.cle === un('filtre'))?.cle ?? 'tous'
  return { responsable: admin ? un('responsable') : undefined, filtre, kanban: un('vue') === 'kanban' }
}
