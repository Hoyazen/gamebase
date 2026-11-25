import './Note.css'

// Encadré "Note" en haut des fiches : un avertissement sur les données
// (le texte vient du jeu : games.notice).
// role="note" : les lecteurs d'écran l'annoncent comme une remarque, à part du contenu principal.
function Note({ children }) {
  return (
    <div role="note" className="note">
      <span className="note__label">Note</span>
      <span className="note__text">{children}</span>
    </div>
  )
}

export default Note
