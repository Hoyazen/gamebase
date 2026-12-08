import { Link } from 'react-router'
import SectionHeading from '../components/SectionHeading.jsx'
import TopBar from '../components/TopBar.jsx'
import './NotFoundPage.css'

// Page 404 (pas de maquette) : adresse inconnue ou 404 de l'API.
function NotFoundPage() {
  return (
    <>
      <title>Page not found - Gamebase</title>
      <TopBar crumbs={[{ label: 'Gamebase', to: '/' }, { label: 'Page not found' }]} />
      <div className="page-content">
        <section className="section">
          <SectionHeading number="404" title="Page not found" />
          <p className="not-found__text">The page you are looking for does not exist or has been moved.</p>
          <Link to="/" className="btn btn-accent not-found__action">Back to home</Link>
        </section>
      </div>
    </>
  )
}

export default NotFoundPage
