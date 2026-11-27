import { Link } from 'react-router'
import LegalPage, { LegalSection } from '../components/LegalPage.jsx'
import {
  CONTACT_EMAIL, HOST_ADDRESS, HOST_NAME, HOST_PHONE, PUBLICATION_DIRECTOR, PUBLISHER_ADDRESS, PUBLISHER_NAME,
} from '../legalInfo.js'

// Mentions légales (/legal), obligatoires pour tout site publié en France :
// loi pour la confiance dans l'économie numérique (LCEN) du 21 juin 2004, article 6.
// Elles disent qui publie le site (éditeur, directeur de la publication) et qui l'héberge.
// Les informations à compléter sont dans legalInfo.js.
function LegalNoticePage() {
  return (
    <LegalPage title="Legal notice">
      <LegalSection number="01" title="Publisher">
        <p>Gamebase (gamebase.me) is published by <strong>{PUBLISHER_NAME}</strong>.</p>
        <ul>
          <li>Address: {PUBLISHER_ADDRESS}</li>
          <li>Contact: {CONTACT_EMAIL}</li>
        </ul>
      </LegalSection>

      <LegalSection number="02" title="Publication director">
        <p>{PUBLICATION_DIRECTOR}</p>
      </LegalSection>

      <LegalSection number="03" title="Host">
        <p>The site is hosted by <strong>{HOST_NAME}</strong>.</p>
        <ul>
          <li>Address: {HOST_ADDRESS}</li>
          <li>Phone: {HOST_PHONE}</li>
        </ul>
      </LegalSection>

      <LegalSection number="04" title="Intellectual property">
        <p>
          Gamebase is a fan-made site. It is not affiliated with, endorsed or sponsored by the publishers
          of the games it covers. Game names, characters, images and trademarks belong to their respective
          owners and are shown for information purposes only.
        </p>
        <p>
          If you own rights to content shown on Gamebase and want it removed, write to {CONTACT_EMAIL}.
        </p>
      </LegalSection>

      <LegalSection number="05" title="Personal data and cookies">
        <p>
          How your data is used, how long it is kept and how to exercise your rights is explained in
          the <Link to="/privacy">Privacy Policy</Link>.
        </p>
      </LegalSection>
    </LegalPage>
  )
}

export default LegalNoticePage
