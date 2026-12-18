'use client'
/* `field`, `sel` et `control` (case à cocher) de la maquette. */
import type { ReactNode } from 'react'

/** `field(name, id, v, type)` : champ non contrôlé (valeur initiale), validé à chaque frappe. */
export function Champ({ t, id, v, type = 'number', maj, placeholder }: {
  t: ReactNode; id: string; v: string | number | null | undefined; type?: string; maj: (v: string) => void; placeholder?: string
}) {
  return (
    <label>{t}<input id={id} type={type} defaultValue={v ?? ''} placeholder={placeholder} {...(type === 'number' ? { min: 0, step: 'any' } : {})}
      onChange={(e) => maj(e.target.value)} /></label>
  )
}

/** `sel(name, id, options, i)` */
export function Choix({ t, id, options, i, maj }: { t: ReactNode; id: string; options: readonly string[]; i: number; maj: (i: number) => void }) {
  return (
    <label>{t}<select id={id} value={i < 0 ? '' : String(i)} onChange={(e) => maj(Number(e.target.value))}>
      {i < 0 && <option value="" disabled>—</option>}
      {options.map((o, j) => <option key={j} value={String(j)}>{o}</option>)}
    </select></label>
  )
}

/** `control(...)` d'une valeur booléenne. */
export function Case({ t, id, v, maj, disabled }: { t: ReactNode; id: string; v: boolean; maj: (v: boolean) => void; disabled?: boolean }) {
  return <label className="check"><input type="checkbox" id={id} checked={v} disabled={disabled} onChange={(e) => maj(e.target.checked)} />{t}</label>
}
