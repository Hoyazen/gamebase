import './ComingSoon.css'

// Cadre « bientôt disponible » : un titre et une phrase, centrés.
// Sert pour les onglets Review, Build et Teams de la fiche personnage, et servira pour la page Guides.
// Props :
//   title    : le titre ("Build coming soon")
//   children : la phrase d'explication
// Le titre est un h2 : c'est le premier titre sous le h1 de la page (le nom de la fiche).
// Il a le style plus petit des h3 de la maquette.
function ComingSoon({ title, children }) {
  return (
    <section className="panel coming-soon">
      <h2 className="coming-soon__title">{title}</h2>
      <p className="coming-soon__text">{children}</p>
    </section>
  )
}

export default ComingSoon
