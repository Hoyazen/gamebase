import { useState } from 'react'
import { formatStat } from '../text.js'
import AnchorSlider from './AnchorSlider.jsx'
import DetailSection from './DetailSection.jsx'
import './PieceStats.css'

// Stats de chaque pièce d'un set d'artefacts selon le niveau choisi (une valeur par niveau).
function PieceStats({ levels, pieces }) {
  // niveau maximum au départ, comme la maquette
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
              <h3 className="piece-stats__name">{piece.piece}</h3>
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
