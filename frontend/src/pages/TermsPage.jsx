import { Link } from 'react-router'
import LegalPage, { LegalSection } from '../components/LegalPage.jsx'
import { CONTACT_EMAIL } from '../legalInfo.js'

// Conditions d'utilisation (/terms) : les règles acceptées à l'inscription (case "I agree to the Terms",
// vérifiée aussi par le back). Elles sont la base légale du traitement des données du compte
// (RGPD, article 6(1)(b), voir la page Privacy Policy).
function TermsPage() {
  return (
    <LegalPage title="Terms">
      <LegalSection number="01" title="About Gamebase">
        <p>
          Gamebase is a free, fan-made information site about video games: characters, weapons, builds,
          tier lists and guides. You can browse it without an account. Creating an account lets you save
          favorites; by creating one, you accept these Terms.
        </p>
      </LegalSection>

      <LegalSection number="02" title="Your account">
        <ul>
          <li>Use an email address that belongs to you.</li>
          <li>Choose a username that does not impersonate anyone and is not offensive.</li>
          <li>Keep your password secret: you are responsible for what is done with your account.</li>
          <li>If you think someone else has used your account, change your password and write to {CONTACT_EMAIL}.</li>
        </ul>
      </LegalSection>

      <LegalSection number="03" title="Acceptable use">
        <p>
          Do not try to access other people’s accounts, to disrupt the site, or to send it automated
          requests in a way that slows it down for others.
        </p>
      </LegalSection>

      <LegalSection number="04" title="Content">
        <p>
          Information on Gamebase is provided for information only. It may be incomplete, outdated or wrong,
          for example when it is based on a test version of a game. We do our best, but we cannot guarantee it.
        </p>
        <p>
          Gamebase is not affiliated with the publishers of the games it covers. Game names, characters,
          images and trademarks belong to their respective owners
          (see the <Link to="/legal">Legal notice</Link>).
        </p>
      </LegalSection>

      <LegalSection number="05" title="Availability">
        <p>
          Gamebase is free. It may change, be interrupted or stop at any time, without notice.
        </p>
      </LegalSection>

      <LegalSection number="06" title="Ending your account">
        <p>
          You can delete your account at any time from the <strong>My account</strong> page: your data and
          favorites are deleted immediately. We may suspend or delete an account that does not follow
          these Terms.
        </p>
      </LegalSection>

      <LegalSection number="07" title="Personal data">
        <p>
          What we collect and why is explained in the <Link to="/privacy">Privacy Policy</Link>.
        </p>
      </LegalSection>

      <LegalSection number="08" title="Changes and applicable law">
        <p>
          These Terms may be updated: the date at the top of the page shows the latest version.
          They are governed by French law. If you have a problem, write to {CONTACT_EMAIL} first, so we can
          try to solve it together.
        </p>
      </LegalSection>
    </LegalPage>
  )
}

export default TermsPage
