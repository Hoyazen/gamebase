// Couleurs dans global.css
function RarityBadge({ rarity }) {
  return <span className={`rarity-badge rarity-badge--${rarity}`}>{rarity}★</span>
}

export default RarityBadge
