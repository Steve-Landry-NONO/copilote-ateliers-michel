import { afterEach, describe, expect, it, vi } from 'vitest'
import { prechargerMessage } from '../src/components/v9/dossier/panneau'

describe('préchargement du message d’envoi', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('ne lance qu’une seule rédaction par devis, même si le message est demandé plusieurs fois', async () => {
    const fetch = vi.fn(async () => new Response(JSON.stringify({ message: { devisId: 'd1', texte: 'Bonjour' } }), { status: 200, headers: { 'content-type': 'application/json' } }))
    vi.stubGlobal('fetch', fetch)
    const a = prechargerMessage('d1')
    const b = prechargerMessage('d1')
    expect(await a).toEqual(await b)
    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it('après un échec, une nouvelle demande relance la rédaction', async () => {
    const fetch = vi.fn(async () => new Response(JSON.stringify({ erreur: 'IA indisponible' }), { status: 503, headers: { 'content-type': 'application/json' } }))
    vi.stubGlobal('fetch', fetch)
    await expect(prechargerMessage('d2')).rejects.toBeTruthy()
    await prechargerMessage('d2').catch(() => {})
    expect(fetch).toHaveBeenCalledTimes(2)
  })
})
