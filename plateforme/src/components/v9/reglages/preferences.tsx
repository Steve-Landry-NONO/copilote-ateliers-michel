'use client'
/* « Ordre de préférence » : fonctions `prefs8` et `rank8` de la maquette (glisser-déposer et flèches). */
import { Fragment, useRef, useState } from 'react'
import { appeler, useCoque } from '../coque'
import { Box } from '../ui'

export interface FamillePreferences { famille: string; fournisseurs: { id: string; nom: string }[] }

export function OrdrePreferences({ familles: initiales }: { familles: FamillePreferences[] }) {
  const { toast, actions } = useCoque()
  const [familles, setFamilles] = useState(initiales)
  const glisse = useRef<[number, number] | null>(null) // `drag8`

  async function rank8(p: number, i: number, k: number) {
    if (i === k) return
    const avant = familles
    const liste = [...familles[p].fournisseurs]
    liste.splice(k, 0, liste.splice(i, 1)[0])
    setFamilles(familles.map((f, j) => (j === p ? { ...f, fournisseurs: liste } : f)))
    try {
      await appeler('/api/preferences', { method: 'PUT', json: { famille: familles[p].famille, fournisseurIds: liste.map((x) => x.id) } })
      toast('Priorité mise à jour')
    } catch (e) {
      setFamilles(avant); toast((e as Error).message)
    }
  }

  return (
    <Box>
      <h2>Ordre de préférence</h2>
      <p>Déplacez les fournisseurs ou utilisez les flèches. Le premier est proposé par défaut.</p>
      {familles.map((f, p) => (
        <Fragment key={f.famille}>
          <h3 className="part">{f.famille}</h3>
          {f.fournisseurs.map((v, i) => (
            <div key={v.id} className="between rank8" draggable onDragStart={() => { glisse.current = [p, i] }}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); const d = glisse.current; if (d?.[0] === p) void rank8(p, d[1], i); glisse.current = null }}>
              <button type="button" className="link" onClick={() => actions.ouvrirFournisseur(v.id)}>⠿ {i + 1} · {v.nom}</button>
              <div>
                {i > 0 && <button type="button" className="action outline" onClick={() => rank8(p, i, i - 1)}>↑</button>}
                {i < f.fournisseurs.length - 1 && <button type="button" className="action outline" onClick={() => rank8(p, i, i + 1)}>↓</button>}
              </div>
            </div>
          ))}
        </Fragment>
      ))}
    </Box>
  )
}
