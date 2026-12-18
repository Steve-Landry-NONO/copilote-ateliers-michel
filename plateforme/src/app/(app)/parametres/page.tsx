/* Paramètres : `show(7)` → `settings(7)` de la maquette, réservé à Bruno. */
import { redirect } from 'next/navigation'
import { FormParametres, type CarteParametres, type ChampParametre } from '@/components/v9/reglages/parametres'
import { Entete, frDate, Pied } from '@/components/v9/ui'
import { prisma } from '@/lib/db'
import { LIBELLES } from '@/lib/reglages'
import { getSession } from '@/lib/session'

type Cle = keyof Awaited<ReturnType<typeof prisma.parametres.findUniqueOrThrow>>
/** Champs et textes d'aide de `settings` (objet `help`), dans l'ordre des quatre cartes. */
const CARTES: { titre: string; champs: [Cle, ChampParametre['type'], string][] }[] = [
  { titre: 'Main-d’œuvre', champs: [
    ['tauxHoraireCents', 'euros', 'Appliqué aux heures cumulées.'], ['heuresParJour', 'nombre', 'Durée par poseur.'],
    ['repasParHeureCents', 'euros', 'Inclut le trajet par personne.'], ['habillageMlCents', 'euros', 'Sur le périmètre du produit.'],
  ] },
  { titre: 'Déplacements', champs: [
    ['coutKmCents', 'euros', 'Par véhicule après franchise.'], ['seuilTrajetMin', 'nombre', 'Durée offerte par trajet.'],
    ['placesVehicule', 'nombre', 'Pour calculer la flotte.'], ['grueCents', 'euros', 'Hors charges.'],
  ] },
  { titre: 'Majorations', champs: [
    ['energiePct', 'nombre', 'Fournitures et main-d’œuvre.'], ['majAccesPct', 'nombre', 'Pose et dépose.'], ['majCentrePct', 'nombre', 'Pose uniquement.'],
    ['plafondMajorationPct', 'nombre', 'Au-delà, prévoir une visite.'], ['surMesurePct', 'nombre', 'Majoration indicative.'],
  ] },
  { titre: 'Devis et relances', champs: [
    ['seuilRevisionHtCents', 'euros', 'Maximum absorbé par devis.'], ['seuilRevisionPct', 'nombre', 'Sur le total initial.'],
    ['validiteJours', 'nombre', 'À partir de l’émission.'], ['acomptePct', 'nombre', 'Sur le montant TTC.'],
    ['relanceJours', 'texte', 'Séparer les jours par une virgule.'], ['revisionMois', 'nombre', 'Fréquence de contrôle énergie.'],
  ] },
]

export default async function Parametres() {
  const s = await getSession()
  if (!s) redirect('/connexion')
  if (s.role !== 'ADMIN') redirect('/')
  const p = await prisma.parametres.findUniqueOrThrow({ where: { atelierId: s.atelierId } })
  const cartes: CarteParametres[] = CARTES.map((c) => ({
    titre: c.titre,
    champs: c.champs.map(([cle, type, aide]) => {
      const v = p[cle] as number | string
      return { cle, type, aide, libelle: LIBELLES[cle], valeur: type === 'euros' ? (v as number) / 100 : v }
    }),
  }))
  // « Dernière modification · Prénom · JJ/MM/AAAA à HH:MM » (`modifiePar` stocke « Prénom N. »).
  const derniere = p.modifiePar && p.modifieLe
    ? `${p.modifiePar.split(' ')[0]} · ${frDate(p.modifieLe)} à ${p.modifieLe.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`
    : '—'
  const aujourdHui = frDate(new Date())
  return (
    <>
      <Entete titre="Paramètres" sousTitre="Simulation de la politique tarifaire de l’entreprise." date={aujourdHui} />
      <FormParametres cartes={cartes} derniere={derniere} />
      <Pied date={aujourdHui} />
    </>
  )
}
