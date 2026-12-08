import './StatGrid.css'

// Cases de stats. Par défaut une colonne par stat ; fluid : cases de 200px min qui passent à la ligne.
function StatGrid({ stats, fluid = false }) {
  return (
    <dl className={fluid ? 'stat-grid stat-grid--fluid' : 'stat-grid'} style={{ '--stat-columns': stats.length }}>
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
