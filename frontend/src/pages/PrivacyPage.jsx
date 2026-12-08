import { Link } from 'react-router'
import LegalPage, { LegalSection } from '../components/LegalPage.jsx'
import { CONTACT_EMAIL, HOSTING_COUNTRY, LOG_RETENTION, PUBLISHER_NAME } from '../legalInfo.js'

// Politique de confidentialité (RGPD, art. 13). Elle décrit ce que fait vraiment le code :
// si le code change, cette page doit suivre.

// en-tête et data-label (carte sur téléphone)
const COLUMNS = { name: 'Cookie', purpose: 'Purpose', duration: 'Duration' }

// les deux seuls cookies du site
const COOKIES = [
  {
    name: 'access_token',
    purpose: 'Keeps you logged in. Set only when you log in. It cannot be read by scripts on the page '
      + '(HttpOnly) and is never sent by other sites (SameSite=Strict).',
    duration: '7 days, deleted when you log out or delete your account',
  },
  {
    name: 'XSRF-TOKEN',
    purpose: 'Protects forms against cross-site request forgery: another site cannot send a request in '
      + 'your name.',
    duration: 'Until you close your browser',
  },
]

function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy">
      <LegalSection number="01" title="Who is responsible">
        <p>
          Your personal data is processed by <strong>{PUBLISHER_NAME}</strong>, publisher of Gamebase
          (see the <Link to="/legal">Legal notice</Link>). For any question about your data,
          write to {CONTACT_EMAIL}.
        </p>
      </LegalSection>

      <LegalSection number="02" title="What we collect">
        <p>You can browse Gamebase without an account. If you create one, we keep only what the account needs:</p>
        <ul>
          <li><strong>Email address</strong>, used to log in.</li>
          <li><strong>Username</strong>.</li>
          <li>
            <strong>Password</strong>, stored only as a BCrypt hash: the password itself is never stored
            and nobody, including us, can read it.
          </li>
          <li><strong>Favorites</strong> you save, and the <strong>date</strong> your account was created.</li>
        </ul>
        <p>
          To protect accounts, the email typed in the login form and your <strong>IP address</strong> are kept
          in memory for at most 15 minutes after a failed login, to limit repeated attempts. Failed logins
          are also written to the server logs, with the email and IP address, never the password.
        </p>
        <p>
          If you are an <strong>administrator</strong>, every entry you create, edit or delete is recorded in a
          change log: your username and account number, the action, the entry, the names of the changed
          fields (not their content) and the date.
        </p>
        <p>
          Nothing else is collected: no analytics, no advertising, no third-party trackers. Fonts are served
          by Gamebase itself, so your browser does not contact any other server.
        </p>
      </LegalSection>

      <LegalSection number="03" title="Why, and on what legal basis">
        <ul>
          <li>
            Creating and running your account, and saving your favorites: this is needed to provide the
            service you asked for, under the <Link to="/terms">Terms</Link> (GDPR, article 6(1)(b)).
          </li>
          <li>
            Limiting login attempts and keeping security logs: our legitimate interest in protecting
            accounts against password-guessing attacks (GDPR, article 6(1)(f)).
          </li>
          <li>
            Keeping the administrators&apos; change log: our legitimate interest in knowing who changed the
            content of the site, to find and fix a mistake or a misuse (GDPR, article 6(1)(f)).
          </li>
        </ul>
      </LegalSection>

      <LegalSection number="04" title="Who can see your data">
        <p>
          Only the publisher. The data is stored by our host, which acts as a processor, on servers
          located in {HOSTING_COUNTRY}. Your data is never sold, rented or shared with anyone else.
        </p>
      </LegalSection>

      <LegalSection number="05" title="How long we keep it">
        <ul>
          <li>
            Account data and favorites: as long as your account exists. When you delete your account, they
            are deleted immediately from the site&apos;s database.
          </li>
          <li>
            Backups: the databases are backed up every night, and each backup is deleted after 14 days at most.
            Data from a deleted account can therefore remain in a backup for up to 14 days, and is never used
            except to restore the site after an incident.
          </li>
          <li>Failed login counters: 15 minutes at most.</li>
          <li>Server logs: {LOG_RETENTION}.</li>
          <li>
            Administrators&apos; change log: 1 year. If an administrator deletes their account, the log keeps
            their username (not their email) for the rest of that year, so that each change can still be traced.
          </li>
        </ul>
      </LegalSection>

      <LegalSection number="06" title="Your rights">
        <p>
          You can access, correct or delete your data, receive it in a portable format, object to its
          processing or ask for it to be restricted (GDPR, articles 15 to 21).
        </p>
        <ul>
          <li>Your account data is shown on the <strong>My account</strong> page.</li>
          <li>
            You can delete your account yourself at any time, from <strong>My account</strong>, with the
            <strong> Delete account</strong> button.
          </li>
          <li>For anything else, write to {CONTACT_EMAIL}. We answer within one month.</li>
        </ul>
        <p>
          If you think your rights are not respected, you can file a complaint with the French data protection
          authority, the CNIL (
          <a href="https://www.cnil.fr" target="_blank" rel="noopener noreferrer">
            www.cnil.fr{' '}<span className="visually-hidden">(opens in a new tab)</span>
          </a>
          ).
        </p>
      </LegalSection>

      <LegalSection number="07" title="Cookies">
        <p>
          Gamebase uses only two cookies. Both are <strong>strictly necessary</strong> for the service you ask
          for (logging in and sending forms safely). Under article 82 of the French Data Protection Act and the
          CNIL guidelines on cookies, such cookies do not need your consent: this is why there is no cookie
          banner. There are no advertising or audience measurement cookies.
        </p>
        {/* Carte par cookie sous 640px. Les rôles ARIA sont répétés : avec display: block,
            certains navigateurs oublient que c'est un tableau. */}
        <table className="data-table" role="table">
          <thead role="rowgroup">
            <tr role="row">
              <th scope="col" role="columnheader">{COLUMNS.name}</th>
              <th scope="col" role="columnheader">{COLUMNS.purpose}</th>
              <th scope="col" role="columnheader">{COLUMNS.duration}</th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            {COOKIES.map((cookie) => (
              <tr key={cookie.name} role="row">
                <td role="cell" data-label={COLUMNS.name}><code>{cookie.name}</code></td>
                <td role="cell" data-label={COLUMNS.purpose}>{cookie.purpose}</td>
                <td role="cell" data-label={COLUMNS.duration}>{cookie.duration}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </LegalSection>

      <LegalSection number="08" title="Changes">
        <p>
          This policy is updated when the way Gamebase uses data changes. The date at the top of the page
          shows the latest version.
        </p>
      </LegalSection>
    </LegalPage>
  )
}

export default PrivacyPage
