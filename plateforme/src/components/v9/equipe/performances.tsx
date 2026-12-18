'use client'
/* Boutons de navigation de l'écran Performances (`analytics`, `stats`, `scopeBar`) : la maquette utilise des <button> qui rappellent `show`. */
import { useRouter } from 'next/navigation'
import type { ReactNode } from 'react'

/** Bouton qui navigue (équivalent de `btn(t, 'show(…)', c)`). */
export function Aller({ href, className = '', children }: { href: string; className?: string; children: ReactNode }) {
  const router = useRouter()
  return <button type="button" className={className} onClick={() => router.push(href)}>{children}</button>
}
