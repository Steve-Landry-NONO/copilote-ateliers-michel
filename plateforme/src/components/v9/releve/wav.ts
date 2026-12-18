/** Convertit un enregistrement navigateur en WAV mono 16 kHz (format accepté par Gemini). */
export async function versWav(blob: Blob): Promise<Blob> {
  const ctx = new AudioContext()
  const source = await ctx.decodeAudioData(await blob.arrayBuffer())
  const taux = 16000
  const hors = new OfflineAudioContext(1, Math.ceil(source.duration * taux), taux)
  const n = hors.createBufferSource()
  n.buffer = source
  n.connect(hors.destination)
  n.start()
  const rendu = await hors.startRendering()
  const pcm = rendu.getChannelData(0)
  const buf = new ArrayBuffer(44 + pcm.length * 2)
  const v = new DataView(buf)
  const ecrire = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)))
  ecrire(0, 'RIFF'); v.setUint32(4, 36 + pcm.length * 2, true); ecrire(8, 'WAVE'); ecrire(12, 'fmt ')
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, taux, true)
  v.setUint32(28, taux * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); ecrire(36, 'data'); v.setUint32(40, pcm.length * 2, true)
  pcm.forEach((x, i) => v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x)) * 0x7fff, true))
  await ctx.close()
  return new Blob([buf], { type: 'audio/wav' })
}
