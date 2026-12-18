import { ErreurMetier } from '@/lib/acces'
import { route } from '@/lib/api'
import { extraireTarif } from '@/lib/ia/tarif'

const MAX = 10 * 1024 * 1024

/** Dépôt d'un tarif (Excel, CSV ou PDF) → propositions de gammes ; rien n'est enregistré ici. */
export async function POST(req: Request) {
  const form = await req.formData().catch(() => null)
  return route(async (s, db) => {
    if (s.role !== 'ADMIN') throw new ErreurMetier('ADMIN_SEULEMENT', 'Réservé à l’administrateur', 403)
    const fichier = form?.get('fichier')
    const fournisseurId = String(form?.get('fournisseurId') ?? '')
    if (!(fichier instanceof File) || !fichier.size) throw new ErreurMetier('FICHIER_MANQUANT', 'Déposez un fichier Excel, CSV ou PDF')
    if (fichier.size > MAX) throw new ErreurMetier('FICHIER_TROP_GROS', 'Fichier trop volumineux (10 Mo maximum)')
    if (!/\.(xlsx|xls|csv|pdf)$/i.test(fichier.name)) throw new ErreurMetier('FORMAT', 'Formats acceptés : .xlsx, .xls, .csv, .pdf')
    const f = await db.fournisseur.findFirst({ where: { id: fournisseurId, atelierId: s.atelierId } })
    if (!f) throw new ErreurMetier('FOURNISSEUR_INCONNU', 'Choisissez le fournisseur du tarif')
    const existantes = new Set((await db.gamme.findMany({ where: { atelierId: s.atelierId }, select: { ref: true } })).map((g) => g.ref))
    const r = await extraireTarif({ nom: fichier.name, mime: fichier.type, contenu: Buffer.from(await fichier.arrayBuffer()) }, f.nom)
    return { ...r, lignes: r.lignes.map((l) => ({ ...l, existe: existantes.has(l.ref) })) }
  })
}
