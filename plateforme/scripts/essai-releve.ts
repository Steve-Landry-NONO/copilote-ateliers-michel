// Essai manuel de la lecture IA : npx tsx scripts/essai-releve.ts <photo.jpg|notes.txt>
import { config } from 'dotenv'
import { readFileSync } from 'node:fs'
config({ path: '.env.local', quiet: true })

async function main() {
  const { analyserReleve } = await import('../src/lib/ia/releve')
  const { prisma } = await import('../src/lib/db')
  const fichier = process.argv[2]
  if (!fichier) throw new Error('Usage : npx tsx scripts/essai-releve.ts <photo|notes.txt>')
  const estTexte = fichier.endsWith('.txt')
  const gammes = await prisma.gamme.findMany()
  const r = await analyserReleve({
    notes: estTexte ? readFileSync(fichier, 'utf8') : '',
    fichiers: estTexte ? [] : [{ mime: fichier.endsWith('.png') ? 'image/png' : 'image/jpeg', base64: readFileSync(fichier).toString('base64') }],
    catalogue: gammes.map((g) => ({ ref: g.ref, designation: g.designation, categorie: g.categorie, fournisseur: g.famille })),
  }, { cache: { lire: async () => null, ecrire: async () => {} } })
  console.log(JSON.stringify(r, null, 2))
}
main()
