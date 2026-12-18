export interface FichierIa { mime: string; base64: string }

export interface DemandeJson {
  systeme: string
  texte: string
  fichiers?: FichierIa[]
  schema: object
}

export interface IaProvider {
  nom: 'gemini' | 'groq'
  genererJson(p: DemandeJson): Promise<unknown>
}

/** vision → Gemini ; texte → Gemini, puis Groq en repli si Gemini échoue. */
export async function getProvider(besoin: 'vision' | 'texte'): Promise<IaProvider> {
  const { gemini } = await import('./gemini')
  if (besoin === 'vision' || !process.env.GROQ_API_KEY) return gemini()
  const { groq } = await import('./groq')
  const principal = gemini()
  const repli = groq()
  return {
    nom: 'gemini',
    async genererJson(p) {
      try { return await principal.genererJson(p) } catch { return repli.genererJson(p) }
    },
  }
}
