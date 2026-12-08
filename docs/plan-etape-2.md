# Plan de l'étape 2 : front React

Case cochée = fait, testé et vérifié dans le navigateur.

## Préparation
- [x] React + Vite, React Router, Vitest + React Testing Library, ESLint, proxy Vite vers le back
- [x] Images dans `frontend/public/images/`, renommées selon les slugs, test qui vérifie qu'aucune ne manque
- [x] Variables CSS (`tokens.css`) et CSS commun (`global.css`)

## Les pages
Pages génériques : une seule `CategoryPage` pour toutes les listes, une seule `EntryPage` pour toutes les fiches (le modèle dépend de la catégorie).
La fiche arme est passée juste après la liste des armes, qu'elle prolonge.

| # | Page | Route | Maquette | Contenu | Fait |
|---|---|---|---|---|---|
| 1 | `GamePage` + `GameLayout` | `/silver-palace` | SilverPalace | mise en page, responsive, « Latest character » (V3 : `release_date`) | ✅ |
| 2 | `CategoryPage` (armes) | `/silver-palace/weapons` | Weapons | recherche, filtre de rareté, `EntryCard` (V4 : `intro`, `item_name`, `short_name`) | ✅ |
| 3 | `EntryPage` : arme | `/silver-palace/weapons/:slug` | Bloodbath | `EntryHero`, `StatGrid`, slider des raffinements, `Note` (V5 : `games.notice`), « Related weapons » (champ `attributes`) | ✅ |
| 4 | `CategoryPage` (autres) | artefacts, epiphanies, catalysts | Artefacts, Epiphanies, Catalysts | forme des cartes et liens lus en base (V6 : `card_style`, `has_details`), `EntryTile`, `data.summary` | ✅ |
| 5 | `CategoryPage` (personnages) | `/silver-palace/characters` | Characters | filtres élément et rôle lus en base (V7 : `category_filters`), cartes `portrait`, image card | ✅ |
| 6 | `EntryPage` : epiphany, artefact | `…/epiphanies/:slug`, `…/artefacts/:slug` | BloodlineFeud, CityGrime | réutilisent la fiche arme ; slider de niveaux sur l'artefact seulement (l'epiphany a des stats fixes à `data.level`) | ✅ |
| 7 | `EntryPage` : personnage | `…/characters/:slug` | Cinderella | onglets, slider de niveaux, compétences ; alias « Ashley » dans `data.alias` ; Review, Build et Teams en « coming soon » | ✅ |
| 8 | `HomePage` + `SiteLayout` | `/` | Main | sidebar des jeux ; V8 : `coming_soon` et `tagline` ; Genshin Impact à venir ; « All games » → `/#games` ; `GameCard` | ✅ |
| 9 | `TierListPage` | `/silver-palace/tier-list` | TierList | `GET /api/games/{game}/tier-list` ; V9 (`intro`, `patch`, `tier_list_tiers`) ; `hasTierList` ; lien « Tier list » juste après la première catégorie (décision validée) | ✅ |
| 10 | `LoginPage` | `/login` | Auth | affichage seulement (branché à l'étape 3) ; onglet dans l'URL ; Discord désactivé ; pas de lien mort | ✅ |

**Pages sans maquette**
- [x] 404, dans la mise en page du jeu
- [x] Guides : « Coming soon » (route fixe `guides` avant `:category`)

**Avant la fin de l'étape**
- [x] Footer : jeux lus depuis `/api/games`
- [x] `/api/games` chargé une seule fois (`GamesProvider`, `useGames`), test d'un seul appel
- [x] Lighthouse sur le build de production (`docs/audits/avant/`)
- Corrections de l'audit :
  - [x] `robots.txt`
  - [x] images réduites (`npm run images`, `.<largeur>w.webp`), `loading="lazy"`, `width`/`height`
  - [x] CLS : `align-content: flex-start`, place réservée pendant le chargement
  - [x] police hébergée par le site (RGPD)
  - [x] code découpé par page (`React.lazy`)
  - [x] nouvel audit (`docs/audits/apres/`)
  - [x] fonds des heros en `<img>` avec `srcSet` et `fetchPriority="high"` (`HeroBackground`)
  - [x] audit final (`docs/audits/final/`), tableau avant → après → final dans le journal
  - [x] `srcset` de « Latest character », bannières et vignettes en version réduite sur mobile
  - [x] test instable : délai de `findBy` porté à 5 s

**Avant la mise en ligne**
- [ ] Tier list : remplacer le classement d'exemple par le vrai
- [ ] Remplir `frontend/src/legalInfo.js` (les pages légales affichent `[À COMPLÉTER]` en attendant)

## Composants communs
Un élément répété dans la maquette = un seul composant.

| Composant | Rôle | Fait |
|---|---|---|
| `AppShell`, `Sidebar`, `BurgerButton`, `HeaderIcons`, `GameNav`, `TopBar`, `Footer`, `CommunityStrip`, `GameLayout` | mise en page d'un jeu | ✅ |
| `SectionHeading`, `CategoryTile`, `RarityBadge`, `LatestCharacter` | page jeu | ✅ |
| `PageHero`, `SearchBox`, `FilterGroup`, `EntryCard`, `EntryImage` | listes | ✅ |
| `EntryHero`, `TagBadge`, `StatGrid`, `Note`, `DetailSection` | fiches | ✅ |
| `AnchorSlider` | un seul slider pour raffinements et niveaux | ✅ |
| `RelatedEntries`, `RelatedSection`, `EffectPanel`, `LoreSection`, `UsedBySection` | blocs communs des fiches | ✅ |
| `ScrollToTop`, `useScrollToHash` | haut de page à chaque changement, sauf vers une ancre | ✅ |
| `EntryTile` | carte horizontale (artefacts, catalysts) | ✅ |
| `PieceStats`, `LevelStats`, `SkillCard`, `PsycheCard` | stats par niveau, compétences, psyches | ✅ |
| `Tabs`, `TabPanel` | onglets accessibles au clavier | ✅ |
| `ComingSoon` | onglets à venir, page Guides | ✅ |
| `SiteNav`, `SiteLayout`, `GameCard` | accueil et pages hors jeu | ✅ |
| `TierRow`, `TierCard` | tier list et « How we rank » | ✅ |
| `AccountBenefits`, `FormField` | login | ✅ |

## À décider avant le français
Les textes MongoDB sont traduisibles (`{ "en": "…" }`), mais pas les colonnes PostgreSQL affichées (`games.name`, `categories.intro`, `entries.name`…), ni `category_filters.label`, ni `frontend/src/labels.js`. Ce dernier contient des libellés propres à Silver Palace, qui devraient venir des données. Options : table de traductions, colonnes par langue, ou textes déplacés dans MongoDB.

## Règles pour chaque page
- Ouvrir la maquette avant de coder.
- Tests Vitest + React Testing Library, API simulée.
- Vérification de bout en bout (front + back via le proxy).
- Résumé dans `journal.md`.
