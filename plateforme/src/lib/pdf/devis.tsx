import { readFileSync } from 'node:fs'
import path from 'node:path'
import { Document, Page, Path, StyleSheet, Svg, Text, View } from '@react-pdf/renderer'
import type { FicheCalculee, Intervention, LigneCalculee } from '../calcul/types'
import { SchemaOuvrage, type CategorieSchema } from './schema'

export interface DonneesDevisPdf {
  numero: string
  version?: number
  date: Date
  validiteJours: number
  acomptePct: number
  tauxHoraireCents: number
  intervention?: Intervention | null
  atelier: { raisonSociale: string; adresse: string; siret: string; rcs: string; tvaIntra: string; rge: string; assureurDecennale: string; mediateur: string; email: string; telephone: string }
  client: { prenom: string; nom: string; adresse: string; ville: string; email: string; telephone: string }
  commercial: { prenom: string; nom: string; email: string; telephone: string }
  fiche: FicheCalculee
  regles: { code: string; libelle: string; mention: string; source: string }[]
}

/** Helvetica (polices standard) n'encode que WinAnsi : on remplace ce qui sort de ce jeu. */
export function propre(t: string): string {
  return t
    .replace(/[\u202f\u00a0]/g, ' ')
    .replace(/≤/g, '<=').replace(/≥/g, '>=').replace(/Δ/g, 'Delta ')
    .replace(/[‐-―]/g, '-')
    .replace(/[^\x20-\x7e\u00a0-\u00ff€œŒ’‘“”…•²³°]/g, '')
}
const fmt = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' })
const eur = (c: number) => propre(fmt.format(c / 100))
const pct = (t: number) => propre(`${(t * 100).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} %`)
const num = (x: number, d = 2) => propre(x.toLocaleString('fr-FR', { maximumFractionDigits: d }))
const jour = (d: Date) => d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' })

/* Palette de l'application : encre, orange atelier, sable. */
const ENCRE = '#1F1F1E'
const ORANGE = '#E8590C'
const SABLE = '#F6F3EE'
const TRAIT = '#E4E0D8'
const GRIS = '#6B6F73'

const s = StyleSheet.create({
  page: { paddingTop: 40, paddingBottom: 56, paddingHorizontal: 40, fontSize: 8.6, fontFamily: 'Helvetica', color: ENCRE, lineHeight: 1.35 },
  // En-tête
  bandeau: { position: 'absolute', top: 0, left: 0, right: 0, height: 5, backgroundColor: ORANGE },
  entete: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 22 },
  carteDevis: { width: 190, backgroundColor: ENCRE, borderRadius: 6, padding: 12, color: '#FFFFFF' },
  carteTitre: { fontSize: 7, letterSpacing: 2, color: '#F5B183', fontFamily: 'Helvetica-Bold', marginBottom: 3 },
  carteNumero: { fontSize: 13, fontFamily: 'Helvetica-Bold', marginBottom: 8 },
  carteLigne: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 2 },
  carteLib: { color: '#B9B6B0', fontSize: 7.5 },
  carteVal: { fontSize: 7.5, fontFamily: 'Helvetica-Bold' },
  // Blocs
  rangee: { flexDirection: 'row', marginBottom: 14 },
  bloc: { flex: 1, backgroundColor: SABLE, borderRadius: 5, padding: 10 },
  etiquette: { fontSize: 6.8, letterSpacing: 1.6, color: GRIS, fontFamily: 'Helvetica-Bold', marginBottom: 4 },
  nom: { fontSize: 10, fontFamily: 'Helvetica-Bold', marginBottom: 2 },
  petit: { fontSize: 7.4, color: GRIS },
  objet: { flexDirection: 'row', borderLeftWidth: 3, borderLeftColor: ORANGE, paddingLeft: 9, paddingVertical: 3, marginBottom: 14 },
  objetLib: { fontFamily: 'Helvetica-Bold', marginRight: 6 },
  // Tableau
  section: { fontSize: 10.5, fontFamily: 'Helvetica-Bold', marginBottom: 6, marginTop: 4 },
  th: { flexDirection: 'row', borderBottomWidth: 1.2, borderBottomColor: ENCRE, paddingBottom: 4, marginBottom: 1 },
  thTexte: { fontSize: 6.8, letterSpacing: 1.2, fontFamily: 'Helvetica-Bold', color: GRIS },
  ligne: { flexDirection: 'row', paddingVertical: 10, borderBottomWidth: 0.6, borderBottomColor: TRAIT },
  zebre: { backgroundColor: '#FBFAF7' },
  cSchema: { width: 86, paddingRight: 10 }, c2: { flex: 1, paddingRight: 10 }, c4: { width: 26, textAlign: 'right' }, c5: { width: 64, textAlign: 'right' }, c7: { width: 70, textAlign: 'right' }, c6: { width: 38, textAlign: 'right' },
  designation: { fontFamily: 'Helvetica-Bold', fontSize: 9.4, color: '#B4460A', marginBottom: 3 },
  puce: { fontSize: 7.3, color: '#4A4E52', marginBottom: 0.8 },
  montant: { fontFamily: 'Helvetica-Bold', color: '#B4460A', fontSize: 9.2 },
  gras: { fontFamily: 'Helvetica-Bold' },
  // Récapitulatif et totaux
  recap: { flexDirection: 'row', marginTop: 14 },
  postes: { flex: 1, marginRight: 16 },
  poste: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3, borderBottomWidth: 0.6, borderBottomColor: TRAIT },
  totaux: { width: 210, borderRadius: 6, borderWidth: 1, borderColor: TRAIT, padding: 10 },
  totalLigne: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 2 },
  ttc: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: ORANGE, color: '#FFFFFF', borderRadius: 4, paddingHorizontal: 8, paddingVertical: 7, marginTop: 6 },
  ttcTexte: { fontFamily: 'Helvetica-Bold', fontSize: 11 },
  // Mentions
  colonnes: { flexDirection: 'row', marginTop: 16 },
  colonne: { flex: 1 },
  mention: { fontSize: 7.4, color: '#3C3F42', marginBottom: 4 },
  encadre: { borderWidth: 1, borderColor: TRAIT, borderRadius: 5, padding: 10, marginBottom: 12 },
  avis: { backgroundColor: '#FFF1E6', borderRadius: 5, padding: 9, marginTop: 10 },
  signature: { height: 64, borderWidth: 1, borderColor: '#C9C4BA', borderStyle: 'dashed', borderRadius: 4, marginTop: 6 },
  // Pied
  piedTrait: { position: 'absolute', bottom: 44, left: 40, right: 40, height: 0.6, backgroundColor: TRAIT },
  piedTexte: { position: 'absolute', bottom: 18, left: 40, right: 40, fontSize: 6.4, color: GRIS },
  rappel: { position: 'absolute', top: 16, left: 40, right: 40, flexDirection: 'row', justifyContent: 'space-between', fontSize: 7, color: GRIS },
})

/** Logo vectoriel de l'atelier (public/logo-v9.svg), redessiné tel quel dans le PDF. */
let tracesLogo: { d: string; fill: string }[] | null = null
function traces(): { d: string; fill: string }[] {
  if (tracesLogo) return tracesLogo
  try {
    const svg = readFileSync(path.join(process.cwd(), 'public', 'logo-v9.svg'), 'utf8')
    tracesLogo = [...svg.matchAll(/<path d="([^"]+)" fill="([^"]+)"/g)].map((m) => ({ d: m[1], fill: m[2] }))
  } catch { tracesLogo = [] }
  return tracesLogo
}
function Logo() {
  const t = traces()
  if (!t.length) return null
  return <Svg viewBox="0 0 300 119" style={{ width: 150, height: 59.5, marginBottom: 10 }}>{t.map((p, i) => <Path key={i} d={p.d} fill={p.fill} />)}</Svg>
}

const OBJET: Record<Intervention, string> = {
  DEPOSE_TOTALE: 'Fourniture et pose de menuiseries, dépose totale des menuiseries existantes',
  RENOVATION: 'Fourniture et pose de menuiseries en rénovation, sur dormant existant',
  NEUF: 'Fourniture et pose de menuiseries en construction neuve',
  AGENCEMENT: 'Conception, fabrication et pose d’agencement sur mesure',
}

function Pied({ d }: { d: DonneesDevisPdf }) {
  const a = d.atelier
  return (
    <>
      <View style={s.piedTrait} fixed />
      <Text style={s.piedTexte} fixed>{propre(`${a.raisonSociale} · ${a.adresse} · SIRET ${a.siret} · ${a.rcs} · TVA ${a.tvaIntra} · ${a.rge} · Décennale : ${a.assureurDecennale}`)}</Text>
    </>
  )
}

const POSE: Record<Intervention, string> = {
  DEPOSE_TOTALE: 'Dépose totale de l’existant, pose en tableau',
  RENOVATION: 'Pose en rénovation sur dormant existant',
  NEUF: 'Pose en applique, construction neuve',
  AGENCEMENT: 'Fabrication atelier, pose sur site',
}
function materiau(designation: string): string | null {
  if (/pvc/i.test(designation)) return 'Menuiserie PVC'
  if (/alu/i.test(designation)) return 'Menuiserie aluminium à rupture thermique'
  if (/ch[eê]ne|bois|m[ée]l[eè]ze/i.test(designation)) return 'Menuiserie bois massif'
  return null
}

/** Caractéristiques affichées sous la désignation : uniquement des faits connus (catalogue, relevé, calcul). */
function caracteristiques(l: LigneCalculee, intervention: Intervention | null | undefined): string[] {
  const perf = [l.uw !== null ? `Uw ${num(l.uw)} W/m²K` : null, l.sw !== null ? `Sw ${num(l.sw)}` : null].filter(Boolean).join(' · ')
  return [
    materiau(l.designation),
    `Dimensions relevées : ${Math.round(l.largeurCm * 10)} × ${Math.round(l.hauteurCm * 10)} mm (L × H)`,
    perf ? `Performances : ${perf}` : null,
    l.fournisseur ? `Fabricant : ${l.fournisseur} · réf. ${l.gammeRef}` : `Réf. ${l.gammeRef}`,
    intervention ? POSE[intervention] : null,
    l.habillageCents ? `Habillage de finition inclus (${eur(l.habillageCents)} HT)` : null,
    'Fourniture, livraison et pose',
  ].filter((x): x is string => !!x)
}

function Ligne({ l, i, intervention }: { l: LigneCalculee; i: number; intervention?: Intervention | null }) {
  return (
    <View style={[s.ligne, i % 2 ? s.zebre : {}]} wrap={false}>
      <View style={s.cSchema}>
        <SchemaOuvrage categorie={l.categorie as CategorieSchema} designation={l.designation} largeurCm={l.largeurCm} hauteurCm={l.hauteurCm} />
      </View>
      <View style={s.c2}>
        <Text style={s.designation}>{propre(l.designation)}</Text>
        {caracteristiques(l, intervention).map((c) => <Text key={c} style={s.puce}>{propre(`•  ${c}`)}</Text>)}
        {l.indicatif && <Text style={[s.puce, { color: ORANGE, fontFamily: 'Helvetica-Bold' }]}>{propre('•  Sur mesure : prix indicatif, à confirmer par le fournisseur')}</Text>}
      </View>
      <Text style={s.c4}>{l.quantite}</Text>
      <Text style={s.c5}>{eur(l.puHtCents)}</Text>
      <Text style={[s.c7, s.montant]}>{eur(l.totalHtCents)}</Text>
      <Text style={s.c6}>{pct(l.tauxTva)}</Text>
    </View>
  )
}

export function DevisPdf({ d }: { d: DonneesDevisPdf }) {
  const f = d.fiche
  const a = d.atelier
  const fin = new Date(d.date.getTime() + d.validiteJours * 86400000)
  const tauxTtc = Math.round(d.tauxHoraireCents * (1 + (f.tva[0]?.taux ?? 0.1)))
  const reduit = f.lignes.some((l) => l.tauxTva < 0.1)
  const reference = `${d.numero} · v${d.version ?? 1}`
  const objet = d.intervention ? OBJET[d.intervention] : 'Fourniture et pose de menuiseries'
  const postes: [string, number][] = [
    [f.habillageCents ? `Fournitures (menuiseries, options et habillage ${eur(f.habillageCents)})` : 'Fournitures (menuiseries et options)', f.fournituresCents],
    [`Main-d'œuvre de pose : ${num(f.heures.total)} h × ${eur(d.tauxHoraireCents)} HT (${eur(tauxTtc)} TTC), ${f.nbPoseurs} poseur(s), ${num(f.nbJours, 1)} jour(s)`, f.moCents],
    ['Déplacement', f.deplacementCents],
    ['Repas des poseurs', f.repasCents],
    ['Équipement (nacelle / échafaudage)', f.equipementCents],
    ['Location de grue', f.grueCents ?? 0],
    ['Frais annexes', f.fraisAnnexesCents ?? 0],
    ['Énergie et consommables', f.energieCents],
  ]
  return (
    <Document title={`Devis ${d.numero}`} author={a.raisonSociale} subject={objet} language="fr">
      <Page size="A4" style={s.page}>
        <View style={s.bandeau} fixed />
        <View style={s.rappel} fixed render={(({ pageNumber, totalPages }: { pageNumber: number; totalPages?: number }) => (
          <>
            <Text>{pageNumber > 1 ? propre(`${a.raisonSociale} · Devis ${reference}`) : ''}</Text>
            <Text style={s.gras}>{totalPages ? `Page ${pageNumber} / ${totalPages}` : `Page ${pageNumber}`}</Text>
          </>
        )) as never} />

        {/* En-tête : identité de l'atelier et carte du devis */}
        <View style={s.entete}>
          <View style={{ maxWidth: 280 }}>
            <Logo />
            <Text style={[s.gras, { fontSize: 9 }]}>{propre(a.raisonSociale)}</Text>
            <Text style={s.petit}>{propre(a.adresse)}</Text>
            <Text style={s.petit}>{propre(`${a.telephone} · ${a.email}`)}</Text>
            <Text style={s.petit}>{propre(a.rge)}</Text>
          </View>
          <View style={s.carteDevis}>
            <Text style={s.carteTitre}>DEVIS</Text>
            <Text style={s.carteNumero}>{propre(reference)}</Text>
            <View style={s.carteLigne}><Text style={s.carteLib}>Date</Text><Text style={s.carteVal}>{jour(d.date)}</Text></View>
            <View style={s.carteLigne}><Text style={s.carteLib}>Valable jusqu'au</Text><Text style={s.carteVal}>{jour(fin)}</Text></View>
            <View style={s.carteLigne}><Text style={s.carteLib}>{f.indicatif ? 'Total TTC estimatif' : 'Total TTC'}</Text><Text style={s.carteVal}>{eur(f.totalTtcCents)}</Text></View>
          </View>
        </View>

        {/* Client et interlocuteur */}
        <View style={s.rangee}>
          <View style={[s.bloc, { marginRight: 10 }]}>
            <Text style={s.etiquette}>CLIENT · ADRESSE DU CHANTIER</Text>
            <Text style={s.nom}>{propre(`${d.client.prenom} ${d.client.nom}`)}</Text>
            <Text>{propre(d.client.adresse)}</Text>
            <Text style={s.petit}>{propre([d.client.telephone, d.client.email].filter(Boolean).join(' · '))}</Text>
          </View>
          <View style={s.bloc}>
            <Text style={s.etiquette}>VOTRE INTERLOCUTEUR</Text>
            <Text style={s.nom}>{propre(`${d.commercial.prenom} ${d.commercial.nom}`)}</Text>
            <Text>{propre(d.commercial.telephone)}</Text>
            <Text style={s.petit}>{propre(d.commercial.email)}</Text>
          </View>
        </View>

        <View style={s.objet}>
          <Text style={s.objetLib}>Objet</Text>
          <Text style={{ flex: 1 }}>{propre(objet)}</Text>
        </View>

        {/* Ouvrages */}
        <Text style={s.section}>Ouvrages</Text>
        <View style={s.th} fixed={false}>
          <Text style={[s.cSchema, s.thTexte]}>SCHÉMA</Text><Text style={[s.c2, s.thTexte]}>DÉSIGNATION</Text>
          <Text style={[s.c4, s.thTexte]}>QTÉ</Text><Text style={[s.c5, s.thTexte]}>PU HT</Text><Text style={[s.c7, s.thTexte]}>TOTAL HT</Text><Text style={[s.c6, s.thTexte]}>TVA</Text>
        </View>
        {f.lignes.map((l, i) => <Ligne key={l.index} l={l} i={i} intervention={d.intervention} />)}
        <Text style={[s.petit, { marginTop: 6 }]}>
          {propre('Schémas en vue intérieure, cotes en millimètres relevées lors de la visite et vérifiées sur place avant fabrication. Images non contractuelles.')}
        </Text>

        {/* Récapitulatif et totaux */}
        <View style={s.recap} wrap={false}>
          <View style={s.postes}>
            <Text style={s.section}>Récapitulatif</Text>
            {postes.filter(([, c]) => c > 0).map(([lib, c]) => (
              <View key={lib} style={s.poste}><Text style={{ flex: 1, paddingRight: 8 }}>{propre(lib)}</Text><Text>{eur(c)}</Text></View>
            ))}
            {f.remiseCents > 0 && <View style={s.poste}><Text>Remise commerciale</Text><Text>{propre(`- ${eur(f.remiseCents)}`)}</Text></View>}
          </View>
          <View style={s.totaux}>
            <View style={s.totalLigne}><Text style={s.gras}>Total HT</Text><Text style={s.gras}>{eur(f.totalHtCents)}</Text></View>
            {f.tva.map((t) => (
              <View key={t.taux} style={s.totalLigne}><Text>{propre(`TVA ${pct(t.taux)} sur ${eur(t.baseCents)}`)}</Text><Text>{eur(t.montantCents)}</Text></View>
            ))}
            <View style={s.ttc}>
              <Text style={s.ttcTexte}>{f.indicatif ? 'Total TTC estimatif' : 'Total TTC'}</Text><Text style={s.ttcTexte}>{eur(f.totalTtcCents)}</Text>
            </View>
            <View style={[s.totalLigne, { marginTop: 6 }]}><Text>{propre(`Acompte à la commande (${pct(d.acomptePct / 100)})`)}</Text><Text style={s.gras}>{eur(f.acompteCents)}</Text></View>
            <View style={s.totalLigne}><Text style={s.petit}>Solde à la fin du chantier</Text><Text style={s.petit}>{eur(f.totalTtcCents - f.acompteCents)}</Text></View>
          </View>
        </View>

        {f.indicatif && (
          <View style={s.avis} wrap={false}>
            <Text style={s.gras}>Prix indicatif, sous réserve de confirmation fournisseur</Text>
            <Text>{propre('Les ouvrages sur mesure sont chiffrés à titre indicatif. Une révision vous sera proposée avant commande si le prix confirmé par le fournisseur dépasse le seuil prévu aux conditions.')}</Text>
          </View>
        )}

        {/* Mentions fiscales et conditions */}
        <View style={s.colonnes} wrap={false}>
          <View style={[s.colonne, { marginRight: 16 }]}>
            <Text style={[s.etiquette, { color: ENCRE }]}>MENTIONS FISCALES</Text>
            {d.regles.length ? d.regles.map((r) => (
              <Text key={r.code} style={s.mention}>{propre(`${r.code} · ${r.mention} (${r.source})`)}</Text>
            )) : <Text style={s.mention}>TVA au taux normal.</Text>}
          </View>
          <View style={s.colonne}>
            <Text style={[s.etiquette, { color: ENCRE }]}>CONDITIONS</Text>
            <Text style={s.mention}>{propre(`Devis gratuit, valable ${d.validiteJours} jours. Acompte de ${pct(d.acomptePct / 100)} à la commande, solde à la fin du chantier. Délai de fabrication communiqué à la commande.`)}</Text>
            <Text style={s.mention}>{propre(`Garantie décennale : ${a.assureurDecennale}. Médiateur de la consommation : ${a.mediateur}.`)}</Text>
          </View>
        </View>

        {/* Accord, attestation, rétractation : à partir d'une nouvelle page, détachables */}
        <View break>
          <Text style={s.section}>Bon pour accord</Text>
          <View style={s.encadre} wrap={false}>
            <Text>{propre(`Je soussigné(e) ${d.client.prenom} ${d.client.nom} accepte le devis ${reference} d'un montant de ${eur(f.totalTtcCents)} TTC et verse un acompte de ${eur(f.acompteCents)}.`)}</Text>
            <Text style={{ marginTop: 8 }}>{propre('Fait à ............................................, le ......../......../............')}</Text>
            <Text style={{ marginTop: 8 }}>{propre('Signature précédée de la mention « Bon pour accord » :')}</Text>
            <View style={s.signature} />
          </View>
          {reduit && (
            <>
              <Text style={s.section}>{propre('Attestation simplifiée · TVA à taux réduit')}</Text>
              <View style={s.encadre} wrap={false}>
                <Text>{propre("J'atteste que les travaux portent sur un local à usage d'habitation achevé depuis plus de deux ans, et qu'ils ne concourent pas à la production d'un immeuble neuf (art. 278-0 bis A et 279-0 bis du CGI). Je conserve une copie de cette attestation et des factures.")}</Text>
                <Text style={{ marginTop: 8 }}>{propre('Nom, date et signature :')}</Text>
                <View style={[s.signature, { height: 46 }]} />
              </View>
            </>
          )}
          <Text style={s.section}>Formulaire de rétractation</Text>
          <View style={s.encadre} wrap={false}>
            <Text style={s.petit}>{propre('Contrat conclu hors établissement : vous disposez de 14 jours à compter de la signature pour vous rétracter (art. L221-18 du Code de la consommation). Complétez et renvoyez ce formulaire uniquement si vous souhaitez vous rétracter.')}</Text>
            <Text style={{ marginTop: 6 }}>{propre(`À l'attention de ${a.raisonSociale}, ${a.adresse}, ${a.email} :`)}</Text>
            <Text>{propre(`Je vous notifie par la présente ma rétractation du contrat portant sur le devis ${reference}.`)}</Text>
            <Text style={{ marginTop: 6 }}>{propre('Commandé le : ................  Nom du client : ..............................................')}</Text>
            <Text style={{ marginTop: 6 }}>{propre('Adresse : ..........................................................................................')}</Text>
            <Text style={{ marginTop: 6 }}>{propre('Date et signature :')}</Text>
            <View style={[s.signature, { height: 40 }]} />
          </View>
        </View>

        <Pied d={d} />
      </Page>
    </Document>
  )
}
