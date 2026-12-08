import { useState } from 'react'
import { formatStat } from '../text.js'
import AnchorSlider from './AnchorSlider.jsx'
import DetailSection from './DetailSection.jsx'
import './LevelStats.css'

// Stats de base d'un personnage selon le niveau choisi. stats : une valeur par niveau, dans l'ordre de levels.
function LevelStats({ levels, stats }) {
  // niveau maximum au départ, comme la maquette
  const [index, setIndex] = useState(levels.length - 1)
  const maxLevel = levels.at(-1)

  return (
    <DetailSection id="level-stats" title="Level stats" subtitle="Base stats by character level">
      <div className="panel level-stats">
        <div className="level-stats__slider">
          <AnchorSlider
            label="Character level"
            steps={levels.map(String)}
            index={index}
            onChange={setIndex}
            value={<>Level <strong>{levels[index]}</strong>/{maxLevel}</>}
          />
        </div>
        {/* une colonne par stat, même sur mobile */}
        <dl className="level-stats__grid" style={{ '--stat-columns': stats.length }}>
          {stats.map((item) => (
            <div key={item.stat} className="level-stats__cell">
              <dt className="level-stats__label">{item.stat}</dt>
              <dd className="level-stats__value">{formatStat(item.values[index], false)}</dd>
            </div>
          ))}
        </dl>
      </div>
    </DetailSection>
  )
}

export default LevelStats
