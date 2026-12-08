import './ComingSoon.css'

// Cadre « bientôt disponible » (onglets du personnage, Guides).
// h2 car c'est le premier titre sous le h1, avec le style des h3 de la maquette.
function ComingSoon({ title, children }) {
  return (
    <section className="panel coming-soon">
      <h2 className="coming-soon__title">{title}</h2>
      <p className="coming-soon__text">{children}</p>
    </section>
  )
}

export default ComingSoon
