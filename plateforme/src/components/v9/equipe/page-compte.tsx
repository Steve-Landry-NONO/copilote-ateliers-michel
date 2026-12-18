/* Écrans « Compte et absences » et « Équipe » : fonction `account(i)` de la maquette (rendu serveur). */
import { prisma } from '@/lib/db'
import { isoLocal, listerTransferts, resumeEquipe } from '@/lib/equipe'
import type { Session } from '@/lib/session-jeton'
import { Box, Entete, frDate, Pair, Pill, plural8 } from '../ui'
import { ArreterRemplacement, BoutonTransfert, ChoixPortefeuille, DateDemonstration } from './compte'
import { AccesMembre, ChangerMotDePasse } from './securite'

/** Date de démonstration (`?date=AAAA-MM-JJ`, jamais avant aujourd'hui) ; sinon maintenant. */
export function dateDemonstration(v: string | string[] | undefined, maintenant: Date = new Date()): Date {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v) || v <= isoLocal(maintenant)) return maintenant
  return new Date(`${v}T12:00:00`)
}

export async function PageCompte({ s, equipe: ecranEquipe, date }: { s: Session; equipe: boolean; date: Date }) {
  const [personnes, transferts, users] = await Promise.all([
    resumeEquipe(prisma, s, date),
    listerTransferts(prisma, s, date),
    prisma.utilisateur.findMany({ where: { atelierId: s.atelierId } }),
  ])
  // `team` de la maquette : l'administrateur d'abord, puis les commerciaux.
  const equipe = users.sort((a, b) => Number(b.role === 'ADMIN') - Number(a.role === 'ADMIN') || a.prenom.localeCompare(b.prenom, 'fr'))
  const aujourdHui = isoLocal(new Date())
  const portefeuilles = (p: (typeof personnes)[number]) =>
    p.voit === 'tous' ? 'tous les portefeuilles' : p.voit.length ? p.voit.join(', ') : 'aucun portefeuille (remplacé)'

  return (
    <>
      <Entete titre={ecranEquipe ? 'Équipe' : 'Compte et absences'} date={frDate(date)}
        sousTitre={ecranEquipe ? 'Bruno supervise les dossiers et les paramètres de l’entreprise.' : 'Gérez les remplacements et les transferts de contacts.'} />
      <div className="builder">
        <div className="stack">
          {ecranEquipe && <Box><ChoixPortefeuille equipe={equipe.map((u) => ({ id: u.id, prenom: u.prenom }))} /></Box>}
          {personnes.map((p) => (
            <Box key={p.id}>
              <div className="between"><h2>{p.prenom} · {p.role}</h2><Pill c={2}>{p.contactsActifs} contacts actifs</Pill></div>
              <p>{p.devis} devis · {p.rendezVous} rendez-vous</p>
              {!ecranEquipe && <BoutonTransfert titulaireId={p.id} />}
              {ecranEquipe && (() => {
                const u = users.find((x) => x.id === p.id)
                return u && <>
                  <Pair a="Accès" b={<Pill c={u.actif ? 2 : 3}>{u.actif ? 'Actif' : 'Désactivé'}</Pill>} />
                  <Pair a="Dernière connexion" b={u.derniereConnexion ? `${frDate(u.derniereConnexion)} à ${u.derniereConnexion.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}` : 'Jamais'} />
                  <AccesMembre id={u.id} actif={u.actif} moi={u.id === s.userId} />
                </>
              })()}
            </Box>
          ))}
          <Box>
            <h2>Historique des transferts</h2>
            {transferts.length ? transferts.map((t) => (
              <div className="part" key={t.id}>
                <Pair a={`${t.de.prenom} → ${t.vers.prenom}`} b={<Pill>{t.etat}</Pill>} />
                <p>{plural8(t.nbContacts, 'contact')} · {frDate(t.debut)}{t.definitif ? '' : ` au ${frDate(t.fin)} inclus`}</p>
                <small>Par {t.par} le {frDate(t.creeLe)}{t.interrompuLe ? ` · Interrompu par ${t.interrompuPar} le ${frDate(t.interrompuLe)}` : ''}</small>
                {t.contacts.map((n, k) => <p key={k}>{n}</p>)}
                {t.peutArreter && <ArreterRemplacement id={t.id} />}
              </div>
            )) : <p>Aucun transfert enregistré.</p>}
          </Box>
        </div>
        <div className="stack">
          {!ecranEquipe && (
            <Box>
              <h2>Sécurité du compte</h2>
              <p>Changer le mot de passe ferme vos sessions ouvertes sur les autres appareils.</p>
              <ChangerMotDePasse />
            </Box>
          )}
          <Box>
            <h2>Règles d’accès</h2>
            <p>Un remplacement temporaire porte sur tout le portefeuille du titulaire : devis, visites et relances. Pendant le remplacement, seuls le remplaçant et Bruno y ont accès.</p>
            <p>Le lendemain de la fin prévue, le titulaire retrouve ses dossiers et les actions enregistrées. Un transfert définitif change le responsable des contacts cochés, sans retour automatique.</p>
          </Box>
          <Box>
            <h2>Tester une absence</h2>
            <p>Avancez la date de simulation pour vérifier le retour automatique des dossiers. La simulation n’enregistre rien : elle montre qui voit quel portefeuille à cette date.</p>
            <DateDemonstration valeur={isoLocal(date)} min={aujourdHui} />
            {personnes.map((p) => <Pair key={p.id} a={`${p.prenom} voit`} b={portefeuilles(p)} />)}
          </Box>
        </div>
      </div>
    </>
  )
}
