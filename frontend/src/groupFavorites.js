// Range la liste des favoris de l'API par jeu, puis par catégorie, dans l'ordre reçu
// (le back trie déjà par jeu, catégorie, rareté et nom). Utilisé par la page « My favorites ».
// Résultat : [{ game, gameName, categories: [{ category, categoryName, hasDetails, items: [...] }] }]
export function groupFavorites(favorites) {
  const games = []
  for (const favorite of favorites) {
    let game = games.find((item) => item.game === favorite.game)
    if (!game) {
      game = { game: favorite.game, gameName: favorite.gameName, categories: [] }
      games.push(game)
    }
    let category = game.categories.find((item) => item.category === favorite.category)
    if (!category) {
      category = {
        category: favorite.category, categoryName: favorite.categoryName,
        hasDetails: favorite.hasDetails, items: [],
      }
      game.categories.push(category)
    }
    category.items.push(favorite)
  }
  return games
}
