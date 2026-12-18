/* Performances : fonctions `analytics`, `stats` et `scopeBar` de la maquette. Tous les indicateurs sont calculés par le serveur (`statistiques`). */
import { redirect } from 'next/navigation'
import { Aller } from '@/components/v9/equipe/performances'
import { Box, Entete, fmt8, frDate, Icone, money, money2, Pair, Pied, plural8 } from '@/components/v9/ui'
import { prisma } from '@/lib/db'
import { statistiques } from '@/lib/equipe'
import { getSession } from '@/lib/session'

const PERIODES = [7, 30, 90] as const

export default async function Performances({ searchParams }: PageProps<'/performances'>) {
  const s = await getSession()
  if (!s) redirect('/connexion')
  const sp = await searchParams
  const periode = PERIODES.find((p) => String(p) === sp.p) ?? 30
  const admin = s.role === 'ADMIN'
  const equipe = admin ? await prisma.utilisateur.findMany({ where: { atelierId: s.atelierId } }) : []
  const responsable = admin && typeof sp.responsable === 'string' && equipe.some((u) => u.id === sp.responsable) ? sp.responsable : undefined
  const maintenant = new Date()
  const st = await statistiques(prisma, s, periode, maintenant, responsable)

  const lien = (p: { p?: number; responsable?: string | null }) => {
    const q = new URLSearchParams()
    const r = p.responsable === undefined ? responsable : p.responsable
    if (r) q.set('responsable', r)
    const per = p.p ?? periode
    if (per !== 30) q.set('p', String(per))
    const t = q.toString()
    return t ? `/performances?${t}` : '/performances'
  }
  const dossiers = (filtre?: string) => {
    const q = new URLSearchParams()
    if (responsable) q.set('responsable', responsable)
    if (filtre) q.set('filtre', filtre)
    const t = q.toString()
    return t ? `/dossiers?${t}` : '/dossiers'
  }

  const moi = equipe.find((u) => u.id === s.userId)
  const portee = [
    { id: null, t: 'Toute l’équipe' },
    { id: s.userId, t: `Mes dossiers · ${moi?.prenom ?? ''}` },
    ...equipe.filter((u) => u.id !== s.userId).sort((a, b) => a.prenom.localeCompare(b.prenom, 'fr')).map((u) => ({ id: u.id, t: u.prenom })),
  ]

  // `stats(ds)` : icônes `navIcons[j]` des écrans ciblés (2 → Dossiers, 5 → Performances).
  const compteurs: [string, string, string, number, string][] = [
    ['Devis envoyés', String(st.devisEnvoyes), 'Sur la période', 2, dossiers()],
    ['Transformation', `${st.transformationPct} %`, `${plural8(st.signes, 'signé')} sur ${st.devisEnvoyes}`, 13, lien({})],
    ['Signé HT', money(st.signeHtCents), 'Sur la période', 2, dossiers('signes')],
    ['En attente HT', money(st.enAttenteHtCents), 'Envoyés et relancés', 2, dossiers('en_cours')],
  ]
  const p = st.parcours
  const etapes: [string, number][] = [['Relevés avec devis', p.relevesAvecDevis], ['Devis envoyés', p.envoyes], ['Relancés', p.relances], ['Signés après relance', p.signesApresRelance]]
  const f = st.fournisseur
  const suivi: [string, string, string][] = [
    ['Envois indicatifs', String(f.envoisIndicatifs), 'Devis envoyés avant confirmation.'],
    ['Réponse moyenne', f.reponseMoyenneJours === null ? '—' : `${fmt8(f.reponseMoyenneJours)} j`, 'Jours entre demande et réponse.'],
    ['Versions révisées', f.versionsReviseesPct === null ? '—' : `${fmt8(f.versionsReviseesPct)} %`, 'Part des confirmations qui dépassent un seuil.'],
    ['Montant absorbé HT', money2(f.montantAbsorbeHtCents), 'Surcoût conservé par l’entreprise.'],
    ['Produits préférés', f.produitsPreferesPct === null ? '—' : `${fmt8(f.produitsPreferesPct)} %`, 'Part correspondant au premier choix actuel.'],
  ]

  return (
    <>
      <Entete titre="Performances" sousTitre="Activité du portefeuille sélectionné." date={frDate(maintenant)} />
      {admin && (
        <div className="scope6"><small>Responsable actuel</small><div className="tabs">
          {portee.map((c) => <Aller key={c.t} href={lien({ responsable: c.id })} className={(responsable ?? null) === c.id ? 'chosen' : ''}>{c.t}</Aller>)}
        </div></div>
      )}
      <div className="tabs">
        {PERIODES.map((t) => <Aller key={t} href={lien({ p: t })} className={periode === t ? 'chosen' : ''}>{t} jours</Aller>)}
      </div>
      <div className="stats">
        {compteurs.map(([n, v, t, j, href]) => (
          <Aller key={n} href={href}><span className="flex"><Icone i={j} z={16} />{n}</span><strong>{v}</strong><small>{t}</small></Aller>
        ))}
      </div>
      <p>Devis envoyés par rapport aux {periode} jours précédents · {st.evolutionEnvois.toLocaleString('fr-FR', { signDisplay: 'always' })}</p>
      <div className="grid">
        <Box>
          <h2>Parcours commercial</h2>
          {etapes.map(([t, n], i) => (
            <div className="part" key={t}>
              <Pair a={t} b={`${n}${i && etapes[i - 1][1] ? ` · ${fmt8((100 * n) / etapes[i - 1][1])} %` : ''}`} />
              <div className="bargraph"><div style={{ width: `${(100 * n) / (etapes[0][1] || 1)}%` }} /></div>
            </div>
          ))}
          <small>Les signatures directes sont comptées dans le taux de transformation global.</small>
          <div className="part breakdown">
            <Pair a="Temps moyen de création" b={st.creationMoyenneMinutes === null ? '—' : `${fmt8(st.creationMoyenneMinutes)} min · contre 75 min à la main`} />
            <Pair a="Montant moyen HT" b={st.montantMoyenEnvoyeHtCents === null ? '—' : money2(st.montantMoyenEnvoyeHtCents)} />
            <Pair a="Délai de signature" b={st.delaiSignatureJours === null ? '—' : `${fmt8(st.delaiSignatureJours)} j`} />
            <Pair a="Motifs de refus" b={[...new Set(st.motifsRefus)].join(', ') || '—'} />
            <Pair a="Expirés" b={st.expires} />
          </div>
        </Box>
        <Box>
          <h2>Suivi fournisseur</h2>
          {suivi.map(([t, v, a]) => (
            <details className="part" key={t}><summary><span>{t}</span><b>{v}</b></summary><p>{a}</p></details>
          ))}
        </Box>
      </div>
      <Pied date={frDate(maintenant)} />
    </>
  )
}
