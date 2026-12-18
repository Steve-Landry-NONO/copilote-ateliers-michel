'use client'
/* Étapes du relevé : `site7`, `evidence7`, `product`/`diagram`, temps et `route8`, `options7`, `info8`/`review7` de la maquette. */
import type { ReactNode } from 'react'
import type { ContexteReleve, DetailsOuvrage, PhotoReleve } from '@/lib/releve-service'
import { Box, fmt8, money2, Note, Pill, plural8 } from '../ui'
import { Case, Champ, Choix } from './champs'
import {
  BATIMENTS, dessin, EQUIPEMENTS, FINITIONS, familles, gammeDe, gammesFamille, INTERVENTIONS, MOTORISATIONS, nombre, OUVERTURES,
  prefere, TAUX, versCents, versCm, versEuros, versMm, VITRAGES, type Brouillon, type Etat, type OuvrageUI, type Simulation,
} from './modele'
import { urlFichier } from './medias'

export interface PropsEtape {
  etat: Etat
  d: Brouillon
  sim: Simulation | null
  majD: (p: Partial<Brouillon>) => void
  majCtx: (p: Partial<ContexteReleve>) => void
  majOuvrage: (i: number, p: Partial<OuvrageUI>) => void
  majDetails: (i: number, p: Partial<DetailsOuvrage>) => void
  aller: (n: number) => void
  zoom: (url: string) => void
}

const pourcent = (t: number) => `${fmt8(t * 100)} %`

/* ---------- 01 Relevé ---------- */

/** Carte « Client et chantier » de `site7`. */
export function ClientChantier({ d, majD, majCtx }: PropsEtape) {
  const c = d.contexte
  const age = c.logementPlus2Ans === null ? 0 : c.logementPlus2Ans ? 1 : 2
  const intervention = INTERVENTIONS.findIndex(([v]) => v === c.intervention)
  return (
    <Box>
      <h2>Client et chantier</h2>
      <div className="form">
        <Champ t="Prénom et nom *" id="in-1name" type="text" v={d.nomComplet} maj={(v) => majD({ nomComplet: v })} />
        <Champ t="Téléphone" id="in-1phone" type="text" v={d.telephone} maj={(v) => majD({ telephone: v })} />
        <Champ t="E-mail" id="in-1email" type="text" v={d.email} maj={(v) => majD({ email: v })} />
        <Champ t="Adresse complète *" id="in-1town" type="text" v={d.adresse} maj={(v) => majD({ adresse: v })} />
        <Choix t="Bâtiment" id="in-1building" options={BATIMENTS} i={Math.max(0, BATIMENTS.indexOf(c.batiment ?? 'Maison'))} maj={(i) => majCtx({ batiment: BATIMENTS[i] })} />
        <Choix t="Logement de plus de 2 ans" id="in-1old" options={['À confirmer', 'Oui', 'Non']} i={age} maj={(i) => majCtx({ logementPlus2Ans: i === 0 ? null : i === 1 })} />
        <Champ t="Étage" id="in-1floor" v={c.etage} maj={(v) => majCtx({ etage: nombre(v) })} />
        <Case t="Sans ascenseur" id="in-1stairs" v={c.sansAscenseur} maj={(v) => majCtx({ sansAscenseur: v })} />
        <Choix t="Intervention" id="in-1job" options={INTERVENTIONS.map(([, l]) => l)} i={intervention} maj={(i) => majCtx({ intervention: INTERVENTIONS[i][0] })} />
        <Champ t="Accès et contraintes" id="in-1constraints" type="text" v={c.acces} maj={(v) => majCtx({ acces: v })} />
      </div>
    </Box>
  )
}

/* ---------- 02 Ouvrages ---------- */

/** `evidence7` : relevé joint (notes, mémo, photos enregistrés). */
export function ReleveJoint({ etat, d, zoom }: Pick<PropsEtape, 'etat' | 'd' | 'zoom'>) {
  const memo = etat.releve.memo ? (JSON.parse(etat.releve.memo) as PhotoReleve) : null
  const photos = etat.releve.photos
  if (!d.notes && !memo && !photos.length) return null
  return (
    <Box>
      <h2>Relevé joint</h2>
      <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{d.notes}</p>
      {memo && <audio controls src={urlFichier(memo)} />}
      <div className="shots7">
        {photos.map((p) => <button key={p.chemin} type="button" className="thumb7" onClick={() => zoom(urlFichier(p))}><img alt="Relevé" src={urlFichier(p)} /></button>)}
      </div>
    </Box>
  )
}

const TRACES_DESSIN = ['M45 16V68M18 16L45 42 18 68', 'M43 16V68M47 16V68M24 42H38M33 37L38 42 33 47', 'M18 16L72 42 18 68', 'M18 22H72M18 30H72M18 38H72M18 46H72M18 54H72M18 62H72']

/** `diagram(x)` */
export function Dessin({ p }: { p: number }) {
  return (
    <svg width="86" height="84" viewBox="0 0 90 84" aria-hidden="true">
      <rect width="90" height="84" rx="9" fill="#f3f1eb" />
      <g stroke="#394543" strokeWidth="2" fill="#dae6e5">
        <rect x="14" y="12" width="62" height="60" /><rect x="18" y="16" width="54" height="52" />
        <path d={TRACES_DESSIN[p]} fill="none" />
      </g>
    </svg>
  )
}

/** `product(x, i)` : une carte par ouvrage. */
export function Produit({ o, i, n, etat, sim, majOuvrage, majDetails, retirer }: PropsEtape & { o: OuvrageUI; i: number; n: number; retirer: () => void }) {
  const g = gammeDe(etat, o.gammeRef)
  const fams = familles(etat)
  const famille = g?.famille ?? null
  const gammes = famille ? gammesFamille(etat, famille) : []
  const homonymes = (x: typeof gammes[number]) => gammes.filter((y) => y.fournisseurId === x.fournisseurId).length > 1
  const ligne = sim?.lignes.find((l) => l.index === i)
  const fin = Math.max(0, FINITIONS.indexOf(o.details.finition ?? FINITIONS[0]))
  const w = versMm(o.largeurCm), h = versMm(o.hauteurCm)
  let devis: ReactNode
  if (!w || !h) devis = <Note>Renseigner les cotes réelles en mm.</Note>
  else if (o.details.surMesure) {
    const pu = o.details.prixIndicatifCents ?? (ligne ? ligne.puHtCents - (o.details.optionsHtCents ?? 0) : null)
    devis = (<>
      <Note>Sur-mesure · cote hors standard ou demande spécifique. Prix à confirmer.</Note>
      <Champ key={`prix${o.k}${o.details.prixIndicatifCents == null ? pu ?? '' : 'saisi'}`} t="Prix indicatif HT par unité · modifiable" id={`price8${i}`} v={versEuros(pu)} maj={(v) => majDetails(i, { prixIndicatifCents: versCents(nombre(v)) })} />
    </>)
  } else if (ligne) devis = <Pill c={2}>{money2(ligne.puHtCents)} HT / unité{ligne.habillageCents ? ' + habillage' : ''}</Pill>
  return (
    <Box>
      <div className="between"><h2>Ouvrage {i + 1}</h2>{n > 1 && <button type="button" className="link" onClick={retirer}>Retirer</button>}</div>
      {o.lecture && !o.confirme && <small>Lu par l’IA, à vérifier{o.lecture.extrait ? ` · « ${o.lecture.extrait} »` : ''}</small>}
      <div className="form">
        <Choix t="Produit" id={`in${i}p`} options={fams} i={famille ? fams.indexOf(famille) : -1} maj={(k) => {
          const premiere = gammesFamille(etat, fams[k])[0]
          majOuvrage(i, { gammeRef: premiere?.ref ?? null, designation: fams[k] })
        }} />
        <Champ t="Quantité *" id={`in${i}q`} v={o.quantite} maj={(v) => { const q = nombre(v); majOuvrage(i, { quantite: q === null ? null : Math.floor(q) }) }} />
        <Champ t="Largeur · mm *" id={`in${i}w`} v={w} maj={(v) => majOuvrage(i, { largeurCm: versCm(nombre(v)) })} />
        <Champ t="Hauteur · mm *" id={`in${i}h`} v={h} maj={(v) => majOuvrage(i, { hauteurCm: versCm(nombre(v)) })} />
        <Choix t="Finition" id={`finish${i}`} options={FINITIONS} i={fin} maj={(k) => majDetails(i, { finition: FINITIONS[k] })} />
      </div>
      <div className="flex part">
        <Dessin p={dessin(g)} />
        <div className="grow">
          <Choix t="Fournisseur" id={`v8${i}`} options={gammes.map((x, j) => `${x.fournisseur}${homonymes(x) ? ` · ${x.designation}` : ''}${j === 0 ? ' ★ Préféré' : ''}`)}
            i={g ? gammes.findIndex((x) => x.ref === g.ref) : -1} maj={(k) => majOuvrage(i, { gammeRef: gammes[k].ref })} />
          {g && <small>Standard {versMm(g.largeurStdCm)} × {versMm(g.hauteurStdCm)} mm</small>}
        </div>
      </div>
      <Case t="Demander du sur-mesure" id={`in${i}custom`} v={!!o.details.surMesure} maj={(v) => majDetails(i, { surMesure: v, ...(v ? {} : { prixIndicatifCents: null }) })} />
      <div id={`quote${i}`}>{devis}</div>
    </Box>
  )
}

/* ---------- 03 Logistique ---------- */

export function Logistique({ etat, d, sim, majCtx, calculerTrajet, occupe }: PropsEtape & { calculerTrajet: () => void; occupe: boolean }) {
  const c = d.contexte
  const equipement = EQUIPEMENTS.findIndex(([v]) => v === c.equipement)
  const auto = c.nbVehicules === null
  const itineraire = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(etat.depart)}&destination=${encodeURIComponent(d.adresse)}`
  const trajet = (p: { minutes?: number | null; km?: number | null }) => {
    const minutes = p.minutes !== undefined ? p.minutes : c.trajet?.minutes ?? null
    const km = p.km !== undefined ? p.km : c.trajet?.km ?? null
    majCtx({ trajet: { minutes: minutes ?? 0, km: km ?? 0 }, trajetCalcule: false })
  }
  return (<>
    <Box>
      <h2>Temps de l’équipe</h2>
      <p>Indiquez les heures cumulées de tous les poseurs.</p>
      <div className="form">
        <Champ t="Pose · h" id="in-1fit" v={c.heuresPose} placeholder={sim ? `${fmt8(sim.heures.base)} (catalogue)` : undefined} maj={(v) => majCtx({ heuresPose: nombre(v) })} />
        <Champ t="Dépose · h" id="in-1out" v={c.heuresDepose} placeholder={sim && c.heuresDepose === null ? `${fmt8(sim.heures.depose)} (calculé)` : undefined} maj={(v) => majCtx({ heuresDepose: nombre(v) })} />
        <Champ t="Poseurs" id="in-1people" v={c.nbPoseurs} placeholder={sim ? String(sim.nbPoseurs) : undefined} maj={(v) => { const n = nombre(v); majCtx({ nbPoseurs: n === null ? null : Math.floor(n) }) }} />
        <Champ t="Frais annexes HT" id="in-1extra" v={versEuros(c.fraisAnnexesCents)} maj={(v) => majCtx({ fraisAnnexesCents: versCents(nombre(v)) })} />
        <Choix t="Matériel et manutention" id="in-1equipment" options={EQUIPEMENTS.map(([, l]) => l)} i={Math.max(0, equipement)} maj={(i) => majCtx({ equipement: EQUIPEMENTS[i][0] })} />
        <Case t="Accès difficile" id="in-1access" v={c.accesDifficile} maj={(v) => majCtx({ accesDifficile: v })} />
        <Case t="Centre-ville" id="in-1city" v={c.hyperCentre} maj={(v) => majCtx({ hyperCentre: v })} />
      </div>
    </Box>
    <Box>
      <h2>Depuis Le Lion-d’Angers</h2>
      <p>Le Lion-d’Angers → {d.adresse}</p>
      <a target="_blank" rel="noopener noreferrer" href={itineraire}>Voir l’itinéraire ↗</a>
      <Case t=" Nombre de véhicules calculé automatiquement" id="in-1auto" v={auto} maj={(v) => majCtx({ nbVehicules: v ? null : sim?.nbVehicules ?? 1 })} />
      {!auto && <Champ t="Véhicules" id="in-1trucks" v={c.nbVehicules} maj={(v) => { const n = nombre(v); majCtx({ nbVehicules: n === null ? 0 : Math.floor(n) }) }} />}
      <div className="form">
        <Champ t="Aller · min" id="in-1min" v={c.trajet ? Math.round(c.trajet.minutes) : null} maj={(v) => trajet({ minutes: nombre(v) })} />
        <Champ t="Aller · km" id="in-1km" v={c.trajet ? Math.round(c.trajet.km * 10) / 10 : null} maj={(v) => trajet({ km: nombre(v) })} />
        <Case t="Matériel lourd" id="in-1heavy" v={c.materielLourd} maj={(v) => majCtx({ materielLourd: v })} />
        <Case t="Location de grue" id="in-1crane" v={c.grue} maj={(v) => majCtx({ grue: v })} />
      </div>
      <button type="button" className="action outline" disabled={occupe || !d.adresse.trim()} onClick={calculerTrajet}>Calculer le trajet</button>
      {c.trajetCalcule && c.trajet && <small>Trajet calculé depuis l’atelier · {Math.round(c.trajet.minutes)} min · {fmt8(Math.round(c.trajet.km * 10) / 10)} km aller.</small>}
      <div id="far" hidden={!sim?.grandDeplacement}>
        <Champ t="Grand déplacement HT" id="in-1manual" v={versEuros(c.grandDeplacementCents)} maj={(v) => majCtx({ grandDeplacementCents: versCents(nombre(v)) })} />
      </div>
    </Box>
  </>)
}

/* ---------- 04 Options ---------- */

/** `options7(x, i)` */
export function Options({ o, i, etat, majDetails }: PropsEtape & { o: OuvrageUI; i: number }) {
  const g = gammeDe(etat, o.gammeRef)
  const x = o.details
  const idx = (liste: string[], v?: string) => Math.max(0, liste.indexOf(v ?? liste[0]))
  return (
    <Box>
      <div className="between"><h2>{g?.famille ?? o.designation}</h2><Pill>{versMm(o.largeurCm)} × {versMm(o.hauteurCm)} mm</Pill></div>
      <p>{g?.fournisseur ?? 'Fournisseur à choisir'} · {prefere(etat, g) ? 'Fournisseur préféré' : 'Hors préférence'} · {plural8(o.quantite ?? 0, 'unité')}</p>
      <div className="form">
        <Choix t="Vitrage" id={`in${i}glass`} options={VITRAGES} i={idx(VITRAGES, x.vitrage)} maj={(k) => majDetails(i, { vitrage: VITRAGES[k] })} />
        <Choix t="Ouverture" id={`in${i}swing`} options={OUVERTURES} i={idx(OUVERTURES, x.ouverture)} maj={(k) => majDetails(i, { ouverture: OUVERTURES[k] })} />
        <Champ t="Coloris / RAL" id={`in${i}ral`} type="text" v={x.ral} maj={(v) => majDetails(i, { ral: v })} />
        <Champ t="Quincaillerie" id={`in${i}hardware`} type="text" v={x.quincaillerie} maj={(v) => majDetails(i, { quincaillerie: v })} />
        <Choix t="Motorisation" id={`in${i}motor`} options={MOTORISATIONS} i={idx(MOTORISATIONS, x.motorisation)} maj={(k) => majDetails(i, { motorisation: MOTORISATIONS[k] })} />
        <Champ t="Accessoire" id={`in${i}accessory`} type="text" v={x.accessoire} maj={(v) => majDetails(i, { accessoire: v })} />
        <Champ t="Uw · W/m²K" id={`in${i}uw`} v={x.uw} placeholder={g?.uw != null ? `${fmt8(g.uw)} (catalogue)` : undefined} maj={(v) => majDetails(i, { uw: nombre(v) })} />
        <Champ t="Sw" id={`in${i}sw`} v={x.sw} placeholder={g?.sw != null ? `${fmt8(g.sw)} (catalogue)` : undefined} maj={(v) => majDetails(i, { sw: nombre(v) })} />
        <Champ t="Options HT / unité" id={`in${i}optionPrice`} v={versEuros(x.optionsHtCents)} maj={(v) => majDetails(i, { optionsHtCents: versCents(nombre(v)) })} />
      </div>
      <small>Suppléments saisis sur tarif vérifié. Les options sans prix restent à confirmer.</small>
    </Box>
  )
}

/* ---------- 05 Fiche ---------- */

/** `info8()` : TVA et points de contrôle. */
export function TvaControle({ etat, d, sim, majCtx, majDetails }: PropsEtape) {
  const c = d.contexte
  return (
    <Box>
      <h2>TVA et points de contrôle</h2>
      <div className="form part">
        <Choix t="Logement de plus de deux ans ?" id="in-1old" options={['À confirmer', 'Oui', 'Non']} i={c.logementPlus2Ans === null ? 0 : c.logementPlus2Ans ? 1 : 2}
          maj={(i) => majCtx({ logementPlus2Ans: i === 0 ? null : i === 1 })} />
        {d.ouvrages.map((o, i) => {
          const taux = o.details.tauxTva ?? sim?.lignes.find((l) => l.index === i)?.tauxTva ?? 0.1
          return <Choix key={o.k} t={`TVA · ${gammeDe(etat, o.gammeRef)?.famille ?? o.designation} ${i + 1}`} id={`in${i}rate`} options={TAUX.map(pourcent)}
            i={TAUX.indexOf(taux as typeof TAUX[number])} maj={(k) => majDetails(i, { tauxTva: TAUX[k] })} />
        })}
      </div>
      <details>
        <summary>Sources consultées</summary>
        {/* Phrase de la maquette (« Catalogue de démonstration… ») adaptée à nos sources réelles. */}
        <p>Catalogue fournisseurs de l’atelier · règles de TVA · trajet calculé ou saisi · paramètres de l’entreprise.</p>
        {(sim?.sources ?? []).map((s) => <p key={s}>{s}</p>)}
      </details>
    </Box>
  )
}

/** `review7(c)` : fiche de contrôle. */
export function FicheControle({ etat, d, sim, majCtx, aller, rejeter }: PropsEtape & { rejeter: () => void }) {
  const c = d.contexte
  const derniere = etat.fiche
  const version = derniere && derniere.decision === 'EN_ATTENTE' ? derniere.version : etat.versions + 1
  const nom = (i: number) => `Ouvrage ${i + 1} · `
  const aVerifier = [
    ...(sim?.alertes ?? []).map((a) => (a.ligne !== undefined ? nom(a.ligne) : '') + a.message),
    ...(c.sansAscenseur && c.etage && !c.accesDifficile && c.etage < 2 ? ['Étage sans ascenseur. Vérifier la majoration d’accès.'] : []),
    ...c.incertitudes.map((x) => `Lecture IA · ${x}`),
    ...c.consignesRetirees.map((x) => `Texte ressemblant à une consigne retiré des notes : « ${x} »`),
  ]
  return (<>
    <Box>
      <div className="between"><h2>Fiche de contrôle</h2><Pill>Version {version}</Pill></div>
      <p>{d.nomComplet} · {d.adresse}</p>
      <h3>À vérifier</h3>
      {aVerifier.map((t, k) => <Note key={k}>À vérifier · {t}</Note>)}
      {/* Maquette : « TVA des frais communs, simulée à 10 % » ; chez nous elle est répartie au prorata des fournitures. */}
      <Note>Les taux restent indicatifs. Contrôler les justificatifs et la TVA des frais communs, répartie au prorata des fournitures.</Note>
      {d.ouvrages.map((o, i) => {
        const g = gammeDe(etat, o.gammeRef)
        const l = sim?.lignes.find((x) => x.index === i)
        return (
          <div key={o.k} className="part">
            <b>{o.quantite} × {g?.famille ?? o.designation} · {versMm(o.largeurCm)} × {versMm(o.hauteurCm)} mm</b>
            <p>{g?.fournisseur ?? '—'} · {l ? money2(l.puHtCents) : '—'} HT/unité · {l?.indicatif ? 'Estimation' : 'Catalogue'}{l ? ` · TVA ${pourcent(l.tauxTva)}` : ''}</p>
          </div>
        )
      })}
      <p>{sim?.nbPoseurs ?? c.nbPoseurs ?? '—'} poseurs · {fmt8(c.heuresPose ?? sim?.heures.base ?? 0)} h de pose et {fmt8(c.heuresDepose ?? sim?.heures.depose ?? 0)} h de dépose avant majorations · {Math.round(c.trajet?.minutes ?? 0)} min aller</p>
      <div className="pills">
        <button type="button" className="action outline" onClick={() => aller(1)}>Corriger les ouvrages</button>
        <button type="button" className="action outline" onClick={() => aller(2)}>Corriger les temps</button>
      </div>
      <div className="form">
        <Champ t="Remise client en %" id="in-1discount" v={c.remiseCommercialePct} maj={(v) => majCtx({ remiseCommercialePct: Math.min(50, nombre(v) ?? 0) })} />
        <Champ t="Commentaire interne" id="in-1comment" type="text" v={c.commentaireInterne} maj={(v) => majCtx({ commentaireInterne: v })} />
      </div>
      <button type="button" className="reject8" onClick={rejeter}>Rejeter la fiche</button>
    </Box>
  </>)
}

