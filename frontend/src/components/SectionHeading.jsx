import { Link } from 'react-router'
import './SectionHeading.css'

// "01 DATABASE ————— All characters". number et link sont facultatifs.
function SectionHeading({ number, title, link }) {
  return (
    <div className="section-heading">
      {number && <span className="section-heading__number">{number}</span>}
      <h2 className="section-heading__title">{title}</h2>
      <span className="section-heading__line" aria-hidden="true" />
      {link && (
        <Link to={link.to} className="section-heading__link">
          {link.label}
        </Link>
      )}
    </div>
  )
}

export default SectionHeading
