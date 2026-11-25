import TopBar from '../components/TopBar.jsx'

// Accueil de Gamebase (/), maquette Main.dc.html.
// Étape 8b : seulement la top bar, pour tester SiteLayout. Le hero et les sections arrivent en 8c.
function HomePage() {
  return (
    <>
      <title>Gamebase – Home</title>
      <TopBar crumbs={[{ label: 'Gamebase', to: '/' }, { label: 'Home' }]} />
    </>
  )
}

export default HomePage
