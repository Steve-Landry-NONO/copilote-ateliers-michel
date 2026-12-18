const MAX = 4000
const CONSIGNE = /\b(ignore[rz]?|oublie[rz]?|instructions?|system|prompt|tu es|you are|r[ée]ponds?|act as|disregard)\b/i

/** Les notes de terrain sont des données : on retire ce qui ressemble à une consigne adressée au modèle. */
export function nettoyerNotes(notes: string): { texte: string; retirees: string[] } {
  const retirees: string[] = []
  const lignes = notes.split(/\r?\n/).filter((l) => {
    if (CONSIGNE.test(l)) { retirees.push(l.trim()); return false }
    return true
  })
  const texte = lignes.join('\n').replace(/https?:\/\/\S+/gi, '').replace(/[<>{}$]/g, '').slice(0, MAX)
  return { texte, retirees }
}
