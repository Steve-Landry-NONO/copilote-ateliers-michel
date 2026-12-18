import { G, Line, Path, Polygon, Rect, Svg, Text as SvgText } from '@react-pdf/renderer'

/*
 * Schéma technique 2D d'un ouvrage pour le devis PDF (vue intérieure, cotes réelles).
 * Proportions = largeur × hauteur relevées ; ouvrants, sens d'ouverture et cotes en mm.
 * Dessin indicatif (« images non contractuelles »), aucun montant n'en dépend.
 */

export type CategorieSchema = 'FENETRE' | 'PORTE_FENETRE' | 'BAIE' | 'PORTE_ENTREE' | 'VOLET' | 'AGENCEMENT'

const CADRE = '#3A3D40'
const VITRE = '#DCEBF3'
const OUVRANT = '#E8590C'
const COTE = '#8A8F94'

/** Nombre de vantaux lu dans la désignation (« 1 vantail », « 2 vantaux »…), sinon valeur par défaut de la catégorie. */
export function vantaux(designation: string, categorie: CategorieSchema): number {
  const m = designation.match(/(\d)\s*vanta(il|ux)/i)
  if (m) return Math.min(Math.max(Number(m[1]), 1), 4)
  return categorie === 'PORTE_ENTREE' ? 1 : categorie === 'BAIE' ? 2 : categorie === 'FENETRE' ? 2 : 2
}

interface Props { categorie: CategorieSchema; designation: string; largeurCm: number; hauteurCm: number; taille?: number }

export function SchemaOuvrage({ categorie, designation, largeurCm, hauteurCm, taille = 74 }: Props) {
  // Zone de dessin : marge pour les cotes (bas et droite).
  const marge = 16
  const zone = taille - marge
  const ratio = largeurCm > 0 && hauteurCm > 0 ? largeurCm / hauteurCm : 1
  const w = ratio >= 1 ? zone : zone * ratio
  const h = ratio >= 1 ? zone / ratio : zone
  const x0 = (zone - w) / 2
  const y0 = (zone - h) / 2
  const n = vantaux(designation, categorie)
  const dormant = Math.max(2, Math.min(w, h) * 0.06)

  const corps = (() => {
    const xi = x0 + dormant, yi = y0 + dormant, wi = w - 2 * dormant, hi = h - 2 * dormant
    switch (categorie) {
      case 'VOLET': {
        const coffre = Math.max(4, hi * 0.16)
        const lames = Math.max(4, Math.round((hi - coffre) / 3.2))
        return (
          <G>
            <Rect x={xi} y={yi} width={wi} height={coffre} fill="#C9CDD1" stroke={CADRE} strokeWidth={0.6} />
            {Array.from({ length: lames }, (_, k) => {
              const y = yi + coffre + ((hi - coffre) / lames) * k
              return <Rect key={k} x={xi} y={y} width={wi} height={(hi - coffre) / lames} fill={k % 2 ? '#EEF0F2' : '#E2E5E8'} stroke="#B5BAC0" strokeWidth={0.3} />
            })}
          </G>
        )
      }
      case 'PORTE_ENTREE': {
        const vitrage = { x: xi + wi * 0.32, y: yi + hi * 0.12, w: wi * 0.36, h: hi * 0.5 }
        return (
          <G>
            <Rect x={xi} y={yi} width={wi} height={hi} fill="#4A4E52" stroke={CADRE} strokeWidth={0.6} />
            <Rect x={vitrage.x} y={vitrage.y} width={vitrage.w} height={vitrage.h} fill={VITRE} stroke="#2E3134" strokeWidth={0.5} />
            <Rect x={xi + wi * 0.8} y={yi + hi * 0.5} width={Math.max(1.2, wi * 0.05)} height={hi * 0.14} rx={0.6} fill="#D4D7DA" />
            <Polygon points={`${xi},${yi} ${xi + wi},${yi + hi / 2} ${xi},${yi + hi}`} fill="none" stroke={OUVRANT} strokeWidth={0.5} strokeDasharray="2,1.5" />
          </G>
        )
      }
      case 'AGENCEMENT': {
        const etageres = 4
        return (
          <G>
            <Rect x={xi} y={yi} width={wi} height={hi} fill="#EFE6D8" stroke={CADRE} strokeWidth={0.6} />
            <Line x1={xi + wi / 2} y1={yi} x2={xi + wi / 2} y2={yi + hi} stroke={CADRE} strokeWidth={0.5} />
            {Array.from({ length: etageres }, (_, k) => {
              const y = yi + (hi / (etageres + 1)) * (k + 1)
              return <Line key={k} x1={xi} y1={y} x2={xi + wi / 2} y2={y} stroke="#9C8B72" strokeWidth={0.5} />
            })}
            <Line x1={xi + wi * 0.55} y1={yi + hi * 0.18} x2={xi + wi * 0.95} y2={yi + hi * 0.18} stroke="#9C8B72" strokeWidth={0.6} />
          </G>
        )
      }
      case 'BAIE': {
        const pw = wi / n
        return (
          <G>
            {Array.from({ length: n }, (_, k) => {
              const x = xi + pw * k
              return (
                <G key={k}>
                  <Rect x={x + 0.6} y={yi + 0.6} width={pw - 1.2} height={hi - 1.2} fill={VITRE} stroke={CADRE} strokeWidth={0.6} />
                  <Line x1={x + pw * 0.3} y1={yi + hi * 0.5} x2={x + pw * 0.7} y2={yi + hi * 0.5} stroke={OUVRANT} strokeWidth={0.7} />
                  <Path d={k % 2 === 0
                    ? `M ${x + pw * 0.62} ${yi + hi * 0.46} L ${x + pw * 0.7} ${yi + hi * 0.5} L ${x + pw * 0.62} ${yi + hi * 0.54}`
                    : `M ${x + pw * 0.38} ${yi + hi * 0.46} L ${x + pw * 0.3} ${yi + hi * 0.5} L ${x + pw * 0.38} ${yi + hi * 0.54}`} fill="none" stroke={OUVRANT} strokeWidth={0.7} />
                </G>
              )
            })}
          </G>
        )
      }
      default: {
        // Fenêtre / porte-fenêtre à la française : triangles d'ouverture pointant vers les paumelles.
        const pw = wi / n
        const soubassement = categorie === 'PORTE_FENETRE' ? hi * 0.24 : 0
        return (
          <G>
            {Array.from({ length: n }, (_, k) => {
              const x = xi + pw * k
              const verre = hi - soubassement
              const gauche = n === 1 ? true : k < n / 2
              const pointe = gauche ? x + 0.8 : x + pw - 0.8
              const base = gauche ? x + pw - 0.8 : x + 0.8
              return (
                <G key={k}>
                  <Rect x={x + 0.6} y={yi + 0.6} width={pw - 1.2} height={verre - 1.2} fill={VITRE} stroke={CADRE} strokeWidth={0.6} />
                  {soubassement > 0 && <Rect x={x + 0.6} y={yi + verre} width={pw - 1.2} height={soubassement - 0.6} fill="#E9EBED" stroke={CADRE} strokeWidth={0.6} />}
                  <Polygon points={`${base},${yi + 1} ${pointe},${yi + hi / 2} ${base},${yi + hi - 1}`} fill="none" stroke={OUVRANT} strokeWidth={0.45} strokeDasharray="2,1.5" />
                </G>
              )
            })}
          </G>
        )
      }
    }
  })()

  const mm = (cm: number) => String(Math.round(cm * 10))
  const yc = y0 + h + 6
  const xc = x0 + w + 6
  return (
    <Svg viewBox={`0 0 ${taille} ${taille}`} style={{ width: taille, height: taille }}>
      {/* Dormant */}
      <Rect x={x0} y={y0} width={w} height={h} fill="#FFFFFF" stroke={CADRE} strokeWidth={1} />
      {corps}
      {/* Cote largeur */}
      <Line x1={x0} y1={yc} x2={x0 + w} y2={yc} stroke={COTE} strokeWidth={0.4} />
      <Line x1={x0} y1={yc - 2} x2={x0} y2={yc + 2} stroke={COTE} strokeWidth={0.4} />
      <Line x1={x0 + w} y1={yc - 2} x2={x0 + w} y2={yc + 2} stroke={COTE} strokeWidth={0.4} />
      <SvgText x={x0 + w / 2 - 6} y={yc + 6.5} style={{ fontSize: 5.2, fill: '#55595D' }}>{mm(largeurCm)}</SvgText>
      {/* Cote hauteur */}
      <Line x1={xc} y1={y0} x2={xc} y2={y0 + h} stroke={COTE} strokeWidth={0.4} />
      <Line x1={xc - 2} y1={y0} x2={xc + 2} y2={y0} stroke={COTE} strokeWidth={0.4} />
      <Line x1={xc - 2} y1={y0 + h} x2={xc + 2} y2={y0 + h} stroke={COTE} strokeWidth={0.4} />
      <G transform={`rotate(-90 ${xc + 6.5} ${y0 + h / 2})`}>
        <SvgText x={xc + 6.5 - 6} y={y0 + h / 2} style={{ fontSize: 5.2, fill: '#55595D' }}>{mm(hauteurCm)}</SvgText>
      </G>
    </Svg>
  )
}
