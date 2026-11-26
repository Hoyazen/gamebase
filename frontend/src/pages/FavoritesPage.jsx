import { Link, useOutletContext } from 'react-router'
import { FAVORITES_PATH } from '../api/favorites.js'
import { useApiData } from '../api/useApiData.js'
import EntryCard from '../components/EntryCard.jsx'
import PageHero from '../components/PageHero.jsx'
import SectionHeading from '../components/SectionHeading.jsx'
import TopBar from '../components/TopBar.jsx'
import { groupFavorites } from '../groupFavorites.js'
import './FavoritesPage.css'

// Page « My favorites » (/account/favorites), réservée aux connectés (RequireAuth dans App.jsx).
// Pas de maquette : en-tête PageHero, titres SectionHeading et cartes EntryCard des listes.
function FavoritesPage() {
  const games = useOutletContext()
  const { data: favorites, error, loading } = useApiData(FAVORITES_PATH)
  const firstLiveGame = games.find((game) => !game.comingSoon)

  return (
    <>
      <title>Gamebase – My favorites</title>
      <TopBar crumbs={[{ label: 'Gamebase', to: '/' }, { label: 'My account', to: '/account' }, { label: 'My favorites' }]} />
      <PageHero eyebrow="My account" title="My favorites" banner={firstLiveGame?.banner} />

      <div className="page-content page-content--compact">
        {loading && <p className="status-message loading-space">Loading…</p>}
        {error && <p className="status-message">Could not load your favorites. Please try again later.</p>}

        {favorites?.length === 0 && (
          <div className="empty-state">
            <span className="empty-state__title">No favorites yet</span>
            <span className="empty-state__text">Open a character, weapon or any entry, then press "Favorite".</span>
            {/* L'ancre #games de l'accueil : la liste des jeux */}
            <Link to="/#games" className="empty-state__button">Browse games</Link>
          </div>
        )}

        {favorites?.length > 0 && groupFavorites(favorites).map((game) => (
          <section key={game.game} className="section" aria-label={game.gameName}>
            <SectionHeading title={game.gameName} link={{ to: `/${game.game}`, label: 'Open game' }} />
            {game.categories.map((category) => (
              <div key={category.category} className="favorites__category">
                <h3 className="favorites__category-title">{category.categoryName}</h3>
                <div className="entry-grid">
                  {category.items.map((item) => (
                    <EntryCard
                      key={item.slug}
                      // Pas de lien si la catégorie n'a pas de fiches détaillées (catalysts)
                      to={category.hasDetails ? `/${game.game}/${category.category}/${item.slug}` : undefined}
                      name={item.shortName ?? item.name}
                      image={item.image}
                      rarity={item.rarity}
                    />
                  ))}
                </div>
              </div>
            ))}
          </section>
        ))}
      </div>
    </>
  )
}

export default FavoritesPage
