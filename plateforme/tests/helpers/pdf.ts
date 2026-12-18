import { inflateSync } from 'node:zlib'

/** Nombre de pages et texte approximatif d'un PDF (flux décompressés, chaînes hexadécimales décodées). */
export function lirePdf(buf: Buffer): { pages: number; texte: string } {
  const brut = buf.toString('latin1')
  const pages = (brut.match(/\/Type\s*\/Page(?!s)/g) ?? []).length
  let texte = ''
  const re = /stream\r?\n/g
  let m: RegExpExecArray | null
  while ((m = re.exec(brut))) {
    const debut = m.index + m[0].length
    const fin = brut.indexOf('endstream', debut)
    try {
      const contenu = inflateSync(buf.subarray(debut, fin)).toString('latin1')
      for (const t of contenu.matchAll(/<([0-9a-fA-F]+)>|\(((?:\\.|[^\\)])*)\)/g)) {
        texte += t[1] ? Buffer.from(t[1], 'hex').toString('latin1') : t[2]
      }
      texte += ' '
    } catch { /* flux non compressé ou image */ }
  }
  return { pages, texte }
}
