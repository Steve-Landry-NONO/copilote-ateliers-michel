import Groq from 'groq-sdk'
import type { IaProvider } from './provider'

export function groq(): IaProvider {
  const apiKey = process.env.GROQ_API_KEY
  return {
    nom: 'groq',
    async genererJson({ systeme, texte, fichiers = [], schema }) {
      if (!apiKey) throw new Error('GROQ_API_KEY manquant')
      if (fichiers.length) throw new Error('Groq : texte seulement')
      const client = new Groq({ apiKey })
      const res = await client.chat.completions.create({
        model: process.env.GROQ_MODEL || 'openai/gpt-oss-120b',
        temperature: 0,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: `${systeme}\nSchéma JSON attendu : ${JSON.stringify(schema)}` },
          { role: 'user', content: texte },
        ],
      })
      return JSON.parse(res.choices[0]?.message?.content ?? 'null')
    },
  }
}
