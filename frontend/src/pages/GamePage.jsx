import { Link, useOutletContext } from 'react-router'
import CategoryTile from '../components/CategoryTile.jsx'
import CommunityStrip from '../components/CommunityStrip.jsx'
import LatestCharacter from '../components/LatestCharacter.jsx'
import SectionHeading from '../components/SectionHeading.jsx'
import TopBar from '../components/TopBar.jsx'
import { buildGameLinks } from '../gameLinks.js'
import { imageVariable } from '../imageStyle.js'
import './GamePage.css'

// Catégories dont l'image remplit toute la tuile (portraits) ; les autres sont centrées en plus petit
const COVER_CATEGORIES = ['characters', 'epiphanies']

// Page d'accueil d'un jeu (/silver-palace), maquette SilverPalace.dc.html.
// Le jeu est déjà chargé par GameLayout, qui le donne avec <Outlet context={game} />.
function GamePage() {
  const game = useOutletContext()
  const links = buildGameLinks(game)
  const hasCharacters = game.categories.some((category) => category.slug === 'characters')

  // Bannière passée au CSS par une variable (le dégradé est dans .hero-banner, global.css)
  const heroStyle = imageVariable('--hero-image', game.banner)

  return (
    <>
      {/* React 19 place automatiquement cette balise <title> dans le <head> de la page */}
      <title>{`${game.name} – Gamebase`}</title>
      <TopBar crumbs={[{ label: 'Gamebase', to: '/' }, { label: game.name }]} />

      <section className="game-hero hero-banner" style={heroStyle}>
        <div className="game-hero__content">
          <span className="eyebrow">Game database</span>
          <h1 className="game-hero__title">
            {game.logo ? <img src={game.logo} alt={game.name} /> : game.name}
          </h1>
          {game.description && <p className="game-hero__description">{game.description}</p>}
          {hasCharacters && (
            <div className="game-hero__actions">
              <Link to={`/${game.slug}/characters`} className="btn btn-accent">Characters</Link>
              {/* Comme le lien de la sidebar : seulement si le jeu a une tier list */}
              {game.hasTierList && <Link to={`/${game.slug}/tier-list`} className="btn btn-ghost">Tier list</Link>}
            </div>
          )}
        </div>
      </section>

      <div className="page-content">
        <section className="section">
          <SectionHeading number="01" title="Database" />
          <div className="tile-grid">
            {links.map((link) => (
              <CategoryTile
                key={link.slug}
                to={link.to}
                name={link.name}
                description={link.description}
                image={link.image}
                cover={COVER_CATEGORIES.includes(link.slug)}
                icon={link.kind === 'tier-list' ? 'letter' : link.kind === 'guides' ? 'book' : undefined}
              />
            ))}
          </div>
        </section>

        {/* Caché si aucun personnage n'a de date de sortie (latestCharacter vaut null) */}
        {game.latestCharacter && (
          <section className="section">
            <SectionHeading
              number="02"
              title="Latest character"
              link={{ to: `/${game.slug}/characters`, label: 'All characters' }}
            />
            <LatestCharacter gameSlug={game.slug} character={game.latestCharacter} />
          </section>
        )}

        <CommunityStrip gameName={game.name} />
      </div>
    </>
  )
}

export default GamePage
