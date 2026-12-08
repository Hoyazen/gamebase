import { Component } from 'react'
import EntryHero from './EntryHero.jsx'

// Attrape les erreurs d'affichage d'une fiche : un data mal formé par l'admin ne doit pas donner une page blanche.
// Une classe, car React n'a pas de hook pour ça.
class EntryErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { failed: false }
  }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  // dans la console pour corriger ; le visiteur ne voit qu'un message général
  componentDidCatch(error) {
    console.error('Entry template failed to render', error)
  }

  render() {
    if (this.state.failed) {
      const { backTo, backLabel, title } = this.props
      return (
        <>
          <EntryHero backTo={backTo} backLabel={backLabel} title={title} />
          <p className="status-message" role="alert">
            This entry could not be displayed. Please try again later.
          </p>
        </>
      )
    }
    return this.props.children
  }
}

export default EntryErrorBoundary
