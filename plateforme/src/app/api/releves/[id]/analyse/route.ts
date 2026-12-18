import { route } from '@/lib/api'
import { analyserLeReleve, enregistrerFichier, type PhotoReleve } from '@/lib/releve-service'
import { etatReleve } from '@/lib/releve-etat'
import type { FichierIa } from '@/lib/ia/provider'

const MAX_PHOTOS = 10

export async function POST(req: Request, ctx: RouteContext<'/api/releves/[id]/analyse'>) {
  const { id } = await ctx.params
  const form = await req.formData()
  return route(async (s, db) => {
    const fichiers: FichierIa[] = []
    const photos: PhotoReleve[] = []
    for (const f of form.getAll('photos').slice(0, MAX_PHOTOS)) {
      if (!(f instanceof File) || !f.type.startsWith('image/')) continue
      const buf = Buffer.from(await f.arrayBuffer())
      photos.push(await enregistrerFichier(db, s, id, f.name, f.type, buf))
      fichiers.push({ mime: f.type, base64: buf.toString('base64') })
    }
    const memo = form.get('memo')
    let memoStocke: PhotoReleve | undefined
    if (memo instanceof File && memo.size > 0) {
      const buf = Buffer.from(await memo.arrayBuffer())
      memoStocke = await enregistrerFichier(db, s, id, memo.name || 'memo.wav', memo.type || 'audio/wav', buf)
      fichiers.push({ mime: memo.type || 'audio/wav', base64: buf.toString('base64') })
    }
    const analyse = await analyserLeReleve(db, s, id, { notes: String(form.get('notes') ?? ''), fichiers, photos, memo: memoStocke })
    return { analyse: { source: analyse.source, erreur: analyse.erreur, transcription: analyse.transcription }, etat: await etatReleve(db, s, id) }
  })
}
