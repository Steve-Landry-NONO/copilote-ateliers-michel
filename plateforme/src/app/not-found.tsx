import Link from 'next/link'

export default function PageIntrouvable() {
  return (
    <main style={{ margin: 0, minHeight: '100dvh', display: 'grid', placeItems: 'center', padding: 24 }}>
      <div className="card pad" style={{ maxWidth: 440, textAlign: 'center', padding: 36 }}>
        <span className="eyebrow">Erreur 404</span>
        <h1 style={{ margin: '12px 0 8px' }}>Page introuvable</h1>
        <p>Cette adresse ne correspond à aucun écran de l’espace commercial.</p>
        <Link href="/" className="action" style={{ marginTop: 22, display: 'inline-flex' }}>Retour à Ma journée</Link>
      </div>
    </main>
  )
}
