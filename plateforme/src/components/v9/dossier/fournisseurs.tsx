'use client'
/* `vendors8(ds)` : une carte par fournisseur, un bloc par devis. */
import type { SuiviFournisseur } from '@/lib/prix-fournisseurs'
import { appeler, useCoque } from '../coque'
import { Box, frDate, Pair, Pill, plural8 } from '../ui'
import { PriceTag, useDossier } from './panneau'

export function CartesFournisseurs({ fournisseurs }: { fournisseurs: SuiviFournisseur[] }) {
  const { actions, toast, rafraichir } = useCoque()
  const nav = useDossier()
  const relancer = async (f: SuiviFournisseur, demandeIds: string[]) => {
    try {
      for (const id of demandeIds) await appeler(`/api/demandes-prix/${id}`, { method: 'PATCH', json: { action: 'relancer' } })
      rafraichir(); toast('Relance fournisseur enregistrée')
    } catch (e) { toast(e instanceof Error ? e.message : 'Erreur inattendue') }
    await nav.fournisseur(f.id)
  }
  return <>
    {fournisseurs.map((f) => (
      <Box key={f.id}>
        <div className="between wrap8">
          <button type="button" className="name8" onClick={() => actions.ouvrirFournisseur(f.id)}>{f.nom}</button>
          <Pill c={f.enAttente ? 0 : 3}>{plural8(f.enAttente, 'demande')}{f.enAttente ? ` · depuis ${f.depuisJours} j` : ''}</Pill>
        </div>
        {f.devis.map((d) => (
          <div key={d.devisId} className="part">
            <button type="button" className="link" onClick={() => actions.ouvrirDossier(d.contactId)}>{d.client} · {d.numero}</button>
            <p>{d.lignes.join(', ')}</p>
            <Pair a={`Demande du ${frDate(new Date(d.demandeLe))}`} b={`Délai ${d.delaiJours} j`} />
            {d.attente
              ? <div className="pills part">
                  <button type="button" className="action outline" onClick={() => relancer(f, d.demandeIds)}>Relancer</button>
                  <button type="button" className="action" onClick={() => nav.confirmerPrix(d.devisId)}>Confirmer le prix</button>
                </div>
              : <PriceTag p={d.etiquette} />}
          </div>
        ))}
      </Box>
    ))}
  </>
}
