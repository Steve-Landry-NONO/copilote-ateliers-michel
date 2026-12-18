/** Affiché dès le clic, pendant que le serveur prépare l'écran : la navigation répond tout de suite. */
export default function Chargement() {
  return (
    <div className="page8-chargement" aria-busy="true" aria-label="Chargement de l’écran">
      <div className="chargement8"><i /><i /></div>
      <div className="page8-tuiles">{[0, 1, 2, 3].map((k) => <div key={k} className="card pad chargement8"><i /><i /></div>)}</div>
      <div className="card pad chargement8"><i /><i /><i /><i /></div>
    </div>
  )
}
