/* Usage : npx tsx scripts/apercu-pdf.ts DEV-2612-038 sortie.pdf : régénère le PDF d'un devis (met aussi à jour son cache). */
import { writeFileSync } from 'node:fs'
import { config } from 'dotenv'
import { creerClient } from '../src/lib/db'
import { genererPdfDevis } from '../src/lib/devis-service'

async function main() {
  config({ path: '.env.local', quiet: true })
  const db = creerClient(process.env.DATABASE_URL ?? 'file:./prisma/dev.db')
  const d = await db.devis.findUniqueOrThrow({ where: { numero: process.argv[2] } })
  writeFileSync(process.argv[3], await genererPdfDevis(db, { userId: 'bruno', atelierId: d.atelierId, role: 'ADMIN' }, d.id))
  await db.$disconnect()
}
main().catch((e) => { console.error(e); process.exit(1) })
