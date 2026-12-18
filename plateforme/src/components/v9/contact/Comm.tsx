/* `comm8(a)` : téléphone, e-mail et adresse cliquables. */
export function Comm({ telephone, email, adresse }: { telephone?: string | null; email?: string | null; adresse?: string | null }) {
  const tel = String(telephone ?? '').replace(/[^+0-9]/g, '')
  return (
    <div className="comm8">
      {tel ? <a href={`tel:${tel}`}>{telephone}</a> : 'Téléphone à compléter'}
      {email ? <a href={`mailto:${encodeURIComponent(email)}`}>{email}</a> : 'E-mail à compléter'}
      {adresse ? <a target="_blank" rel="noopener noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(adresse)}`}>{adresse} ↗</a> : null}
    </div>
  )
}
