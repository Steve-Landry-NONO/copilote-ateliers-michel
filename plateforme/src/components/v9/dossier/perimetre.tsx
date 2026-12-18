'use client'
/* `scopeBar()` : filtre « Responsable actuel » réservé à l'administrateur (paramètre d'URL `resp`). */
import { usePathname, useRouter } from 'next/navigation'

export function Perimetre({ options, actuel }: { options: { id: string; libelle: string }[]; actuel: string | null }) {
  const router = useRouter()
  const chemin = usePathname()
  const choix = [{ id: null as string | null, libelle: 'Toute l’équipe' }, ...options]
  return (
    <div className="scope6">
      <small>Responsable actuel</small>
      <div className="tabs">
        {choix.map((o) => (
          <button key={o.id ?? 'tous'} type="button" className={actuel === o.id ? 'chosen' : ''} onClick={() => router.push(o.id ? `${chemin}?responsable=${encodeURIComponent(o.id)}` : chemin)}>{o.libelle}</button>
        ))}
      </div>
    </div>
  )
}
