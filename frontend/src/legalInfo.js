// Informations des pages légales (Legal notice, Privacy Policy, Terms), écrites une seule fois.
// Les valeurs [À COMPLÉTER] sont à remplacer par les vraies informations avant la mise en ligne :
// elles sont affichées telles quelles dans les pages, pour qu'aucun oubli ne passe inaperçu.

// Éditeur du site (loi LCEN, article 6) : la personne qui publie Gamebase
export const PUBLISHER_NAME = '[À COMPLÉTER : prénom et nom de l’éditeur]'
// Adresse postale de l'éditeur. Un particulier qui publie à titre non professionnel peut ne pas la
// publier, à condition d'avoir donné son identité et son adresse à l'hébergeur (LCEN, article 6, III, 2).
export const PUBLISHER_ADDRESS = '[À COMPLÉTER : adresse postale, ou « Private individual: address provided to the host » (LCEN art. 6 III 2)]'
// Adresse email de contact : questions, exercice des droits RGPD
export const CONTACT_EMAIL = '[À COMPLÉTER : adresse email de contact]'
// Directeur de la publication : en général l'éditeur lui-même pour un site personnel
export const PUBLICATION_DIRECTOR = '[À COMPLÉTER : prénom et nom du directeur de la publication]'

// Hébergeur du site (LCEN, article 6) : nom, adresse et téléphone obligatoires
export const HOST_NAME = '[À COMPLÉTER : nom ou raison sociale de l’hébergeur]'
export const HOST_ADDRESS = '[À COMPLÉTER : adresse de l’hébergeur]'
export const HOST_PHONE = '[À COMPLÉTER : téléphone de l’hébergeur]'
// Pays des serveurs : dit si les données quittent l'Union européenne (RGPD, articles 44 et suivants)
export const HOSTING_COUNTRY = '[À COMPLÉTER : pays des serveurs, par exemple France]'

// Durée de conservation des journaux du serveur (échecs de connexion, avec email et adresse IP).
// La CNIL recommande de 6 mois à 1 an pour des journaux de sécurité. Valeur validée à l'étape 5 :
// garantie par journald sur le serveur (MaxRetentionSec=170day et MaxFileSec=7day, soit 177 jours au plus).
export const LOG_RETENTION = '6 months at most'

// Date de la dernière mise à jour des textes, affichée en haut de chaque page
export const LEGAL_UPDATED = '[À COMPLÉTER : date de mise en ligne des textes]'
