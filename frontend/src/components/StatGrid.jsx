import './StatGrid.css'

// Cases de stats ("HP 24,000", "ATK 2,400"...).
// Props :
//   stats : liste de { stat, value }, dans l'ordre d'affichage (forme du document MongoDB)
// Une colonne par stat, comme la maquette (3 stats = 3 colonnes, même sur mobile).
// Le nombre de colonnes est passé au CSS par la variable --stat-columns.
function StatGrid({ stats }) {
  return (
    <dl className="stat-grid" style={{ '--stat-columns': stats.length }}>
      {stats.map((item) => (
        <div key={item.stat} className="stat-grid__cell">
          <dt className="stat-grid__label">{item.stat}</dt>
          <dd className="stat-grid__value">{item.value}</dd>
        </div>
      ))}
    </dl>
  )
}

export default StatGrid
