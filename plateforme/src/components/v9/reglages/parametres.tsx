'use client'
/* « Paramètres » : fonctions `settings(7)` et `storeCfg` de la maquette. Saisie en euros, envoi en centimes. */
import { useState, type FormEvent } from 'react'
import { appeler, useCoque } from '../coque'
import { Box } from '../ui'

export interface ChampParametre { cle: string; libelle: string; aide: string; type: 'euros' | 'nombre' | 'texte'; valeur: number | string }
export interface CarteParametres { titre: string; champs: ChampParametre[] }

export function FormParametres({ cartes, derniere }: { cartes: CarteParametres[]; derniere: string }) {
  const { toast, rafraichir } = useCoque()
  const [occupe, setOccupe] = useState(false)

  async function storeCfg(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const corps: Record<string, number | string> = {}
    for (const c of cartes.flatMap((x) => x.champs)) {
      const brut = (form.elements.namedItem('c' + c.cle) as HTMLInputElement).value.trim()
      if (c.type === 'texte') { corps[c.cle] = brut.replace(/\s/g, ''); continue }
      const n = Number(brut.replace(',', '.'))
      if (brut === '' || !Number.isFinite(n)) return toast(`Vérifiez les paramètres · ${c.libelle}`)
      corps[c.cle] = c.type === 'euros' ? Math.round(n * 100) : n
    }
    setOccupe(true)
    try {
      await appeler('/api/parametres', { method: 'PUT', json: corps })
      toast('Paramètres enregistrés'); rafraichir()
    } catch (x) {
      toast((x as Error).message)
    } finally { setOccupe(false) }
  }

  return (
    <form onSubmit={storeCfg} className="stack">
      <p>Dernière modification · {derniere}</p>
      {cartes.map((t) => (
        <Box key={t.titre}>
          <h2>{t.titre}</h2>
          <div className="form part">
            {t.champs.map((c) => (
              <div key={c.cle}>
                <label>{c.libelle}<input id={'c' + c.cle} name={'c' + c.cle} type={c.type === 'texte' ? 'text' : 'number'} defaultValue={c.valeur} required
                  {...(c.type === 'texte' ? {} : { min: 0, step: 'any' })} /></label>
                <small>{c.aide}</small>
              </div>
            ))}
          </div>
        </Box>
      ))}
      <button className="action" disabled={occupe}>Enregistrer les paramètres</button>
    </form>
  )
}
