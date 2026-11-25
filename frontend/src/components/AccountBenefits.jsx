import './AccountBenefits.css'

// Les avantages d'un compte : des textes du site Gamebase, pas d'un jeu, donc écrits ici
const BENEFITS = ['Save your favourite games', 'Bookmark characters & guides', 'Get notified of updates']

// Liste des avantages d'un compte, avec un petit carré orange devant chacun.
// Utilisée deux fois : bloc « Join Gamebase » de l'accueil, et partie visuelle du login.
// Props :
//   column : true pour une liste en colonne (login) ; sinon, en ligne qui passe à la ligne (accueil)
function AccountBenefits({ column = false }) {
  return (
    <ul className={column ? 'account-benefits account-benefits--column' : 'account-benefits'}>
      {BENEFITS.map((benefit) => (
        <li key={benefit}>{benefit}</li>
      ))}
    </ul>
  )
}

export default AccountBenefits
