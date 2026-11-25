import './StatGrid.css'

// Cases de stats ("HP 24,000", "ATK 2,400"...).
// Props :
//   stats : liste de { stat, value }, dans l'ordre d'affichage (forme du document MongoDB)
//   fluid : colonnes souples. Par défaut, une colonne par stat, même sur mobile (maquette Bloodbath).
//           Avec fluid, les cases font au moins 200px et passent à la ligne, 2 par ligne au minimum
//           (maquette Bloodline Feud, 4 stats).
// Le nombre de colonnes est passé au CSS par la variable --stat-columns.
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
