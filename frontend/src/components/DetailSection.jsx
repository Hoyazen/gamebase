import './DetailSection.css'

// Une section d'une fiche détaillée : grand titre, petit sous-titre facultatif, puis le contenu.
// Props :
//   id       : ancre de la section ("stats"), pour pouvoir y faire un lien (/...#stats)
//   title    : le titre ("Stats")
//   subtitle : le sous-titre ("Final stats"), facultatif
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
