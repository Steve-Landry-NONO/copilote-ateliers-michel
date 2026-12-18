/* Fournisseurs : `show(6)` → `prefs8()` de la maquette, réservé à Bruno. */
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { OrdrePreferences, type FamillePreferences } from '@/components/v9/reglages/preferences'
import { Box, Entete, frDate, Pied } from '@/components/v9/ui'
import { prisma } from '@/lib/db'
import { getSession } from '@/lib/session'

/** Ordre d'affichage des familles de la maquette (`families`) ; les autres suivent par ordre alphabétique. */
const ORDRE = ['Fenêtre PVC', 'Baie aluminium', 'Porte-fenêtre PVC', 'Volet roulant']
const rangFamille = (f: string) => { const i = ORDRE.indexOf(f); return i < 0 ? ORDRE.length : i }

export default async function Fournisseurs() {
  const s = await getSession()
  if (!s) redirect('/connexion')
  if (s.role !== 'ADMIN') redirect('/')
  const [fournisseurs, prefs] = await Promise.all([
    prisma.fournisseur.findMany({ where: { atelierId: s.atelierId } }),
    prisma.preferenceFournisseur.findMany({ where: { atelierId: s.atelierId }, orderBy: { rang: 'asc' } }),
  ])
  const noms = new Map(fournisseurs.map((f) => [f.id, f.nom]))
  const parFamille = new Map<string, FamillePreferences>()
  for (const p of prefs) {
    const f = parFamille.get(p.famille) ?? { famille: p.famille, fournisseurs: [] }
    f.fournisseurs.push({ id: p.fournisseurId, nom: noms.get(p.fournisseurId) ?? '—' })
    parFamille.set(p.famille, f)
  }
  const familles = [...parFamille.values()].sort((a, b) => rangFamille(a.famille) - rangFamille(b.famille) || a.famille.localeCompare(b.famille, 'fr'))
  const aujourdHui = frDate(new Date())

  return (
    <>
      <Entete titre="Fournisseurs" sousTitre="Ordre de préférence et choix par famille de produits." date={aujourdHui} />
      <OrdrePreferences familles={familles} />
      <Box>
        <h2>Tarifs fournisseurs</h2>
        <p>Importez une grille Excel, CSV ou PDF : chaque prix lu est à vérifier avant d’être ajouté au catalogue.</p>
        <Link href="/fournisseurs/import" className="action outline">Importer un tarif</Link>
      </Box>
      <Pied date={aujourdHui} />
    </>
  )
}
