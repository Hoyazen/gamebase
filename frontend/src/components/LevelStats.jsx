import { useState } from 'react'
import { formatStat } from '../text.js'
import AnchorSlider from './AnchorSlider.jsx'
import DetailSection from './DetailSection.jsx'
import './LevelStats.css'

// Section "Level stats" d'un personnage (maquette Cinderella) : un slider de niveau,
// puis les stats de base au niveau choisi.
// Props :
//   levels : les niveaux du slider ([1, 20, 40, 60, 70, 80])
//   stats  : liste de { stat: "Base HP", values: [...] }, avec une valeur par niveau,
//            dans le même ordre que levels (forme du document MongoDB, comme les pièces d'un artefact)
function LevelStats({ levels, stats }) {
  // Index du niveau choisi : la page s'ouvre sur le niveau maximum, comme la maquette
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
        {/* Une colonne par stat, même sur mobile (3 dans la maquette) ; <dl> comme StatGrid */}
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
