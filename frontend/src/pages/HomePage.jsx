import { Link, useOutletContext } from 'react-router'
import GameCard from '../components/GameCard.jsx'
import { DiscordIcon, DocumentIcon, GridIcon, PersonIcon, RankingIcon } from '../components/icons.jsx'
import SectionHeading from '../components/SectionHeading.jsx'
import TopBar from '../components/TopBar.jsx'
import { DISCORD_URL } from '../constants.js'
import { imageVariable } from '../imageStyle.js'
import { useScrollToHash } from '../useScrollToHash.js'
import './HomePage.css'

// Les 4 cases de "What you'll find" : des textes du site Gamebase, pas d'un jeu, donc écrits ici
const FEATURES = [
  { title: 'Characters & stats', text: 'Every character with skills, stats and recommended gear.', Icon: PersonIcon },
  { title: 'Tier lists', text: 'Clear rankings, updated as the game evolves.', Icon: RankingIcon },
  { title: 'Guides & builds', text: 'Beginner tips, team building and in-depth builds.', Icon: DocumentIcon },
  { title: 'Many games, one place', text: 'Each game gets its own space, same clear layout.', Icon: GridIcon },
]

// Les avantages d'un compte (bloc "Make Gamebase yours.")
const ACCOUNT_BENEFITS = ['Save your favourite games', 'Bookmark characters & guides', 'Get notified of updates']

// Accueil de Gamebase (/), maquette Main.dc.html.
// La liste des jeux est déjà chargée par SiteLayout, qui la donne avec <Outlet context={games} />.
function HomePage() {
  const games = useOutletContext()
  // /#games : descend jusqu'à la section Games (liens "All games")
  useScrollToHash()

  // Fond du hero : la bannière du premier jeu disponible (Silver Palace dans la maquette).
  // Elle vient des données : quand un autre jeu sera ajouté en tête de liste, le fond suivra.
  const firstLiveGame = games.find((game) => !game.comingSoon)
  const heroStyle = imageVariable('--hero-image', firstLiveGame?.banner)

  return (
    <>
      <title>Gamebase – Home</title>
      <TopBar crumbs={[{ label: 'Gamebase', to: '/' }, { label: 'Home' }]} />

      {/* .hero-banner (global.css) : le même dégradé que la maquette, de gauche à droite */}
      <section className="home-hero hero-banner" style={heroStyle}>
        <div className="home-hero__content">
          <span className="eyebrow">The multi-game database</span>
          <h1 className="home-hero__title">
            Know<br />your game<span className="home-hero__dot" aria-hidden="true">.</span>
          </h1>
          <p className="home-hero__text">
            Characters, stats, builds, guides and tier lists — one clear space for every game.
          </p>
        </div>
      </section>

      <div className="page-content">
        {/* id="games" : la cible des liens "All games" (/#games) */}
        <section className="section home-games" id="games">
          <SectionHeading number="01" title="Games" link={{ to: '/#games', label: 'All games' }} />
          <div className="home-games__list">
            {games.map((game) => (
              <GameCard key={game.slug} game={game} />
            ))}
          </div>
        </section>

        <section className="section">
          <SectionHeading number="02" title="What you'll find" />
          <div className="home-features">
            {FEATURES.map(({ title, text, Icon }) => (
              <div key={title} className="home-features__item">
                <span className="home-features__icon"><Icon /></span>
                <h3 className="home-features__title">{title}</h3>
                <p className="home-features__text">{text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="section">
          <SectionHeading number="03" title="Join Gamebase" />
          <div className="home-join">
            <div className="home-account">
              <div className="home-account__head">
                <span className="home-account__label">Free account</span>
                <h3 className="home-account__title">
                  Make Gamebase<br />yours<span className="home-hero__dot" aria-hidden="true">.</span>
                </h3>
              </div>
              <ul className="home-account__benefits">
                {ACCOUNT_BENEFITS.map((benefit) => (
                  <li key={benefit}>{benefit}</li>
                ))}
              </ul>
              {/* La page de connexion arrive en page 10 : les deux boutons y mènent déjà */}
              <div className="home-account__actions">
                <Link to="/login" className="btn btn-accent">Create account</Link>
                <Link to="/login" className="btn btn-ghost">Log in</Link>
              </div>
            </div>

            <a href={DISCORD_URL} target="_blank" rel="noopener noreferrer" className="home-discord">
              <DiscordIcon size={44} />
              <div className="home-discord__text">
                <h3 className="home-discord__title">Join the<br />Discord</h3>
                <p className="home-discord__description">Chat with players, share your teams and suggest content.</p>
                <span className="home-discord__action">Join the server</span>
              </div>
            </a>
          </div>
        </section>
      </div>
    </>
  )
}

export default HomePage
