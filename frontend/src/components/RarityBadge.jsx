// Badge de rareté : "5★" sur fond doré, "4★" violet, "3★" bleu (couleurs dans global.css).
// Props :
//   rarity : nombre d'étoiles (3, 4 ou 5)
function RarityBadge({ rarity }) {
  return <span className={`rarity-badge rarity-badge--${rarity}`}>{rarity}★</span>
}

export default RarityBadge
