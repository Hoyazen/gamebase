import { useState } from 'react'
import { formatStat } from '../text.js'
import AnchorSlider from './AnchorSlider.jsx'
import DetailSection from './DetailSection.jsx'
import './PieceStats.css'

// Section "Pieces" d'un set d'artefacts (maquette CityGrime) : un slider de niveau,
// puis les stats de chaque pièce au niveau choisi.
// Props :
//   levels : les niveaux du slider ([20, 40, 60, 70, 80])
//   pieces : liste de { piece: "Head", stats: [{ stat: "DEF", percent: false, values: [...] }] },
//            avec une valeur par niveau, dans le même ordre que levels (forme du document MongoDB)
function PieceStats({ levels, pieces }) {
  // Index du niveau choisi : la page s'ouvre sur le niveau maximum, comme la maquette
  const [index, setIndex] = useState(levels.length - 1)
  const maxLevel = levels.at(-1)

  return (
    <DetailSection id="pieces" title="Pieces" subtitle="Stats of each piece by level">
      <div className="panel piece-stats">
        <div className="piece-stats__slider">
          <AnchorSlider
            label="Piece level"
            steps={levels.map(String)}
            index={index}
            onChange={setIndex}
            value={<>Level <strong>{levels[index]}</strong>/{maxLevel}</>}
          />
        </div>
        <div className="piece-stats__grid">
          {pieces.map((piece) => (
            <div key={piece.piece} className="piece-stats__piece">
              {/* h3 : chaque pièce est un sous-titre de la section "Pieces" */}
              <h3 className="piece-stats__name">{piece.piece}</h3>
              {/* <dl> : chaque stat est un couple nom / valeur, comme dans StatGrid */}
              <dl className="piece-stats__list">
                {piece.stats.map((item) => (
                  <div key={item.stat} className="piece-stats__row">
                    <dt className="piece-stats__label">{item.stat}</dt>
                    <dd className="piece-stats__value">{formatStat(item.values[index], item.percent)}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
      </div>
    </DetailSection>
  )
}

export default PieceStats
