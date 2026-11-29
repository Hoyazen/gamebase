import { Component } from 'react'
import EntryHero from './EntryHero.jsx'

// « Error boundary » autour du modèle d'une fiche (EntryPage).
// Le contenu MongoDB (data) est écrit par l'admin en JSON libre : il peut être valide pour le serveur
// mais avoir une forme que le modèle React n'attend pas (une liste à la place d'un objet).
// Sans ce composant, l'erreur d'affichage remonterait jusqu'en haut et React viderait toute la page
// (page blanche). Avec lui, seule la fiche est remplacée par son nom et un message.
//
// C'est une classe, la seule du projet : React ne propose pas de hook pour attraper les erreurs
// d'affichage, seulement ces deux méthodes de classe.
// Props :
//   backTo, backLabel : lien de retour vers la liste, comme dans l'en-tête des fiches
//   title             : le nom de la fiche
//   children          : le modèle de la fiche
class EntryErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { failed: false }
  }

  // Appelée par React quand un composant enfant lance une erreur pendant l'affichage :
  // le nouvel état fait afficher le message à la place des enfants
  static getDerivedStateFromError() {
    return { failed: true }
  }

  // Appelée ensuite avec l'erreur : elle est écrite dans la console du navigateur pour la corriger.
  // Le visiteur, lui, ne voit qu'un message général.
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
