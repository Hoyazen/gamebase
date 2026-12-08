# Enchaînement des pages

Schéma de navigation de Gamebase (version `v1.0.0`), établi d'après les routes de `frontend/src/App.jsx` et les liens des pages et composants. Version graphique : `diagrammes/enchainement.puml`.

## 1. Les pages et leurs routes

| Page | Route | Mise en page | Accès |
|---|---|---|---|
| Accueil | `/` | SiteLayout | public |
| Connexion / Inscription | `/login`, `/login?tab=signup` | SiteLayout | public |
| Pages légales | `/terms`, `/privacy`, `/legal` | SiteLayout | public |
| Mon compte | `/account` | SiteLayout | connecté |
| Mes favoris | `/account/favorites` | SiteLayout | connecté |
| Espace admin | `/admin` | SiteLayout | rôle ADMIN |
| Fiches d'une catégorie (admin) | `/admin/:game/:category` | SiteLayout | rôle ADMIN |
| Nouvelle fiche | `/admin/:game/:category/new` | SiteLayout | rôle ADMIN |
| Modifier une fiche | `/admin/:game/:category/:slug/edit` | SiteLayout | rôle ADMIN |
| Page d'un jeu | `/:game` | GameLayout | public |
| Liste d'une catégorie | `/:game/:category` | GameLayout | public |
| Fiche | `/:game/:category/:slug` | GameLayout | public |
| Tier list | `/:game/tier-list` | GameLayout | public |
| Guides (« Coming soon ») | `/:game/guides` | GameLayout | public |
| Page 404 | toute adresse inconnue | selon l'endroit | public |

Les chemins fixes (`login`, `admin`, `tier-list`, `guides`) sont toujours préférés par React Router aux paramètres (`:game`, `:category`) : « login » n'est jamais pris pour un jeu.

## 2. Navigation commune

Présente sur toutes les pages, elle n'est pas répétée dans les tableaux suivants :
- **logo** → Accueil ;
- **sidebar** : la liste des jeux (pages du site) ou les rubriques du jeu (catégories, tier list juste après les personnages, guides) ;
- **fil d'Ariane** (TopBar), par exemple Gamebase › Silver Palace › Weapons ;
- **icône du compte** → `/account` pour un connecté, `/login` pour un visiteur ;
- **footer** → jeux, Terms, Privacy Policy, Legal notice, « Create an account », Discord (site externe) ;
- sur mobile (< 792px), la sidebar devient un **menu burger** plein écran, avec les mêmes liens.

## 3. Parcours de consultation

| Depuis | Action | Vers |
|---|---|---|
| Accueil | carte d'un jeu disponible | Page du jeu |
| Accueil | carte d'un jeu « Coming soon » | *(pas de lien : carte grisée)* |
| Accueil | « Create account » / « Log in » | Connexion, onglet Sign up / Log in |
| Page du jeu | tuile d'une catégorie, bouton « Characters » | Liste d'une catégorie |
| Page du jeu | bouton ou tuile « Tier list » | Tier list |
| Page du jeu | bloc « Latest character » | Fiche du personnage |
| Liste | carte d'une fiche | Fiche *(pas de lien pour une catégorie sans fiche détaillée, comme les catalysts)* |
| Fiche | lien de retour de l'en-tête | Liste de la catégorie |
| Fiche | carte « Related » | Autre fiche |
| Tier list | personnage classé | Fiche du personnage |

## 4. Parcours du compte

| Depuis | Action | Vers |
|---|---|---|
| Fiche | étoile « favori », sans être connecté | Connexion, puis **retour à la fiche** |
| Connexion | inscription réussie | Connexion, onglet Log in, email déjà rempli |
| Connexion | connexion réussie | page demandée avant la connexion, sinon Mon compte |
| Connexion | Terms, Privacy Policy (formulaire d'inscription) | Pages légales, **nouvel onglet** (le formulaire n'est pas perdu) |
| Mon compte | « My favorites » | Mes favoris |
| Mon compte | « Admin » (affiché pour le rôle ADMIN) | Espace admin |
| Mon compte | « Log out », ou suppression du compte | Accueil |
| Mes favoris | carte d'un favori | Fiche |
| Mes favoris | « Browse games » (aucun favori) | Accueil, section des jeux |

## 5. Parcours de l'administration

| Depuis | Action | Vers |
|---|---|---|
| Espace admin | une catégorie | Fiches de la catégorie (admin) |
| Espace admin | une fiche du journal ou du contrôle de cohérence | Modifier la fiche |
| Fiches (admin) | « New entry » | Nouvelle fiche |
| Fiches (admin) | « Edit » | Modifier la fiche |
| Nouvelle fiche | création réussie | Modifier la fiche, message « Entry created. » |
| Modifier la fiche | « View entry » | Fiche publique (ou la liste, si la catégorie n'a pas de fiche détaillée) |
| Modifier la fiche | « Back to the list », ou suppression | Fiches de la catégorie (admin) |

Après une création ou une suppression, l'adresse est **remplacée** (`replace`) : le bouton « Retour » du navigateur ne ramène pas sur un formulaire déjà envoyé ni sur une fiche supprimée.

## 6. Pages protégées et erreurs

| Situation | Résultat |
|---|---|
| Visiteur sur `/account` ou `/account/favorites` | redirigé vers `/login`, puis ramené à la page demandée après la connexion |
| Visiteur ou USER sur une page `/admin…` | **page 404** : la page ne révèle pas qu'elle existe |
| Jeu, catégorie ou fiche inconnus, ou jeu « Coming soon » | page 404, dans la mise en page du jeu ou du site |
| Page 404 | « Back to home » → Accueil |

Ces protections du front ne sont qu'un confort d'affichage : c'est le back qui refuse les appels (401 sans connexion, 403 sans le rôle ADMIN).

## 7. Schéma simplifié (texte)

```
Accueil ──► Page du jeu ──► Liste ──► Fiche ◄── Tier list
   │            │                       │  ▲
   │            └──► Tier list, Guides  │  └── Mes favoris ◄── Mon compte
   │                                    │                         ▲   │
   └──► Connexion ◄── (favori sans être connecté)                 │   │
             └──────────── connexion réussie ─────────────────────┘   │
                                                                      ▼
                       Espace admin ──► Fiches (admin) ──► Nouvelle fiche
                             │                │                 │
                             └────────────────┴──► Modifier ◄───┘
                                                       │
                                                       └──► Fiche publique
```
