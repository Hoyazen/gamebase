import './AccountBenefits.css'

// textes du site, pas d'un jeu
const BENEFITS = ['Save your favourite games', 'Bookmark characters & guides', 'Get notified of updates']

// Avantages d'un compte (accueil et login). column : en colonne pour le login.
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
