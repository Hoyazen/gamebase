import './Note.css'

// Avertissement en haut des fiches (games.notice).
function Note({ children }) {
  return (
    <div role="note" className="note">
      <span className="note__label">Note</span>
      <span className="note__text">{children}</span>
    </div>
  )
}

export default Note
