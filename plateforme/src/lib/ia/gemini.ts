import { GoogleGenAI } from '@google/genai'
import type { IaProvider } from './provider'

export function gemini(): IaProvider {
  const apiKey = process.env.GEMINI_API_KEY
  return {
    nom: 'gemini',
    async genererJson({ systeme, texte, fichiers = [], schema }) {
      if (!apiKey) throw new Error('GEMINI_API_KEY manquant')
      const ai = new GoogleGenAI({ apiKey })
      const res = await ai.models.generateContent({
        model: process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite',
        contents: [{ role: 'user', parts: [{ text: texte }, ...fichiers.map((f) => ({ inlineData: { mimeType: f.mime, data: f.base64 } }))] }],
        config: { systemInstruction: systeme, temperature: 0, responseMimeType: 'application/json', responseJsonSchema: schema },
      })
      return JSON.parse(res.text ?? 'null')
    },
  }
}
