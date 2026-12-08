import './DetailSection.css'

// Section d'une fiche. id sert d'ancre (/...#stats).
function DetailSection({ id, title, subtitle, children }) {
  return (
    <section className="detail-section" aria-labelledby={id}>
      <div className="detail-section__head">
        <h2 id={id} className="detail-section__title">{title}</h2>
        {subtitle && <span className="detail-section__subtitle">{subtitle}</span>}
      </div>
      {children}
    </section>
  )
}

export default DetailSection
