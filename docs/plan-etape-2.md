# Plan de l'étape 2 : front React

Ce fichier est relu au début de chaque page. Une case cochée = fait, testé et vérifié dans le navigateur.

## Préparation
- [x] Projet React + Vite (JavaScript), React Router, Vitest + React Testing Library, ESLint, proxy Vite vers le back
- [x] Images déplacées dans `frontend/public/images/` et renommées selon les slugs (`git mv`), test Vitest qui vérifie qu'aucune image ne manque
- [x] Variables CSS (`styles/tokens.css`) et CSS commun (`styles/global.css`)

## Les pages
Les pages sont **génériques** : une seule `CategoryPage` pour toutes les listes, une seule `EntryPage` pour toutes les fiches, qui choisit son modèle selon la catégorie de l'URL.

**Changement d'ordre :** la fiche arme (prévue en page 5) passe en page 3, juste après la liste des armes, parce qu'elle prolonge directement la page 2 (les cartes de la liste mènent à la fiche). Les anciennes pages 3 et 4 deviennent 4 et 5.

| # | Page | Route | Maquette | Contenu | Fait |
|---|---|---|---|---|---|
| 1 | `GamePage` + `GameLayout` | `/silver-palace` | SilverPalace | composants de mise en page, responsive, `GET /api/games/{game}`, « Latest character » (migration V3, `release_date`) | ✅ |
| 2 | `CategoryPage` (armes) | `/silver-palace/weapons` | Weapons | recherche, filtre de rareté, `EntryCard` (migration V4 : `intro`, `item_name`, `short_name`) | ✅ |
| 3 | `EntryPage` : arme | `/silver-palace/weapons/:slug` | Bloodbath | première fiche : `EntryHero`, `StatGrid`, `AnchorSlider` (raffinements), `Note` (migration V5 : `games.notice`), « Related weapons » (champ `attributes` du DTO de liste) | ✅ |
| 4 | `CategoryPage` (autres) | artefacts, epiphanies, catalysts | Artefacts, Epiphanies, Catalysts | même page, recherche seule ; forme des cartes et liens lus en base (migration V6 : `card_style`, `has_details`), `EntryTile`, description `data.summary` (texte traduit, ajouté à `attributes`) | ✅ |
| 5 | `CategoryPage` (personnages) | `/silver-palace/characters` | Characters | filtres élément et rôle lus en base (migration V7 : table `category_filters`), carte `portrait` (V7), image card (`data.images.card`, règle des objets plats dans `attributes`), élément, rôle et identité des 13 personnages dans le jeu d'essai | ✅ |
| 6 | `EntryPage` : epiphany, artefact | `…/epiphanies/:slug`, `…/artefacts/:slug` | BloodlineFeud, CityGrime | réutilisent la page 3 ; slider de niveaux des pièces sur l'artefact seulement (l'epiphany n'en a pas dans la maquette : stats fixes au niveau `data.level`, 70 dans le jeu d'essai) | ✅ |
| 7 | `EntryPage` : personnage | `…/characters/:slug` | Cinderella | la plus complexe : onglets, slider de niveaux, compétences ; sous-titre « Ashley » sous « Cinderella » dans un champ à part, `data.alias: { "en": "Ashley" }` (le nom reste « Cinderella » sur les cartes et dans la recherche) ; `levels` + `levelStats` sur le modèle des artefacts, `skillLevel` ; Review, Build et Teams en `ComingSoon` | ✅ |
| 8 | `HomePage` + `SiteLayout` | `/` | Main | deuxième mise en page (sidebar des jeux) ; migration V8 : `games.coming_soon` (carte « Coming soon », 404 sur la page du jeu, tri : jeux disponibles d'abord) et `games.tagline` (ligne sous le logo) ; Genshin Impact dans le jeu d'essai (`genshin-impact.json`, sans catégorie) ; « All games » → `/#games` (`useScrollToHash`) ; fond du hero = bannière du premier jeu disponible ; `GameCard` | ✅ |
| 9 | `TierListPage` | `/silver-palace/tier-list` | TierList | route API en plus : `GET /api/games/{game}/tier-list`, tier list de la maquette dans le jeu d'essai ; migration V9 (`tier_lists.intro`, `tier_lists.patch`, table `tier_list_tiers`), `hasTierList` dans le détail du jeu (lien de la sidebar seulement s'il est vrai, plus de règle sur la catégorie characters ; le lien « Tier list » est placé **juste après la première catégorie**, dans la sidebar et dans les tuiles de la page jeu, décision validée) | ✅ |
| 10 | `LoginPage` | `/login` | Auth | affichage seulement, le formulaire sera branché à l'étape 3 ; onglet dans l'adresse (`/login?tab=signup` pour « Create account »), bouton Discord désactivé, pas de lien mort (Forgot password, Terms, Privacy en texte) | ✅ |

**Pages sans maquette**
- [x] Page 404, dans la mise en page du jeu et avec le style des titres existants
- [x] Guides : « Coming soon » (`GuidesPage`, route fixe `guides` avant `:category`)

**À faire avant la fin de l'étape 2**
- [x] Footer : lister les jeux depuis `/api/games` (le footer charge la liste lui-même, helper de test `pageCalls`)
- [x] `/api/games` chargé une seule fois pour tout le site : contexte React (`GamesProvider`, `useGames`) lu par `SiteLayout` et `Footer`, test d'un seul appel
- [x] Commentaire d'`AnchorSlider` mis à jour (les niveaux sont faits)
- [x] Lighthouse sur la version de production (`npm run build` puis `npm run preview`, qui reprend le proxy `/api`) : scores et causes dans le journal, rapports dans `docs/audits/avant/`
- Corrections de l'audit, dans l'ordre :
  - [x] `robots.txt`
  - [x] images réduites (`sharp`, `npm run images`, convention `.<largeur>w.webp`) : fonds en webp, `.320w` pour les listes, `srcset` de l'artwork, logo `.128w` ; `loading="lazy"` et `width`/`height`
  - [x] CLS : `align-content: flex-start` sur `.app-shell`, place réservée pendant le chargement (`loading-space`)
  - [x] police Inter Tight hébergée par le site, un seul fichier variable (RGPD, `securite.md`)
  - [x] découpage du code par page (`React.lazy`, `Suspense` dans les deux mises en page)
  - [x] nouvel audit pour comparer (`docs/audits/apres/`), comparaison dans le journal
  - [x] accueil : refaire l'audit, fenêtre au premier plan (3 fois : performance 89, Speed Index 1,4 s)
  - [x] fond des heros, LCP de toutes les pages : composant `HeroBackground` (`<img>` avec `srcSet` 960w / 1920w, `fetchPriority="high"`, `alt=""`) sur les 4 heros, `.960w` des fonds par `npm run images`
  - [x] audit final (`docs/audits/final/`), tableau avant → après → final dans le journal
  - [x] « Latest character » : `srcset` de l'artwork (640w, 1024w, original) avec un `sizes` adapté au bloc, × 1,9 sur ordinateur (zoom du cadrage)
  - [x] bannière de la sidebar (`GameNav`) : version 960w sur mobile
  - [x] cartes des jeux de l'accueil (`GameCard`) : version 960w sur mobile
  - [x] vignettes des jeux de la sidebar de l'accueil (`SiteNav`) : version `.128w` des fonds (`npm run images`, vérifiée par `images.test.js`)
  - [x] test instable « affiche l'en-tête de l'arme » : délai de `findBy` porté à 5 s (`setupTests.js`), suite lancée 5 fois au vert

**À faire avant la mise en ligne**
- [ ] Tier list : remplacer le classement d'exemple de la maquette (bloc `tierList` de `silver-palace.json`) par le vrai classement
- [ ] Remplir `frontend/src/legalInfo.js` (éditeur, contact, directeur de la publication, hébergeur, pays des serveurs, durée des logs, date des textes) : tant qu'ils ne sont pas remplis, les pages légales affichent `[À COMPLÉTER]`

## Composants communs prévus
Un élément répété dans la maquette = un seul composant.

| Composant | Rôle | Fait |
|---|---|---|
| `AppShell`, `Sidebar`, `BurgerButton`, `HeaderIcons`, `GameNav`, `TopBar`, `Footer`, `CommunityStrip`, `GameLayout` | mise en page des pages d'un jeu | ✅ |
| `SectionHeading`, `CategoryTile`, `RarityBadge`, `LatestCharacter` | page jeu | ✅ |
| `PageHero`, `SearchBox`, `FilterGroup`, `EntryCard`, `EntryImage` | pages de liste | ✅ |
| `EntryHero` | en-tête des 4 fiches détaillées | ✅ |
| `TagBadge` | « Saviour », « Ignis »… | ✅ |
| `StatGrid` | cases de stats | ✅ |
| `AnchorSlider` | le même slider pour les raffinements (arme) et les niveaux (artefact, epiphany, personnage) | ✅ |
| `Note` | bandeau « Data based on CBT2 » | ✅ |
| `DetailSection` | titre et sous-titre d'une section de fiche (ajouté en page 3) | ✅ |
| `RelatedEntries` | bloc « Related » : fiches groupées par rareté, avec `EntryCard` en version `compact` (ajouté en page 3) | ✅ |
| `ScrollToTop` | remonte en haut de la page à chaque changement d'adresse (ajouté en page 3) ; sauf vers une adresse avec une ancre, où le hook `useScrollToHash` descend jusqu'à l'ancre (page 8) | ✅ |
| `EntryTile` | carte horizontale des listes Artefacts et Catalysts, lien facultatif (ajouté en page 4) | ✅ |
| `EffectPanel`, `LoreSection`, `UsedBySection`, `RelatedSection` | blocs communs des fiches, sortis de la fiche arme (ajoutés en page 6) | ✅ |
| `PieceStats` | stats des pièces d'un artefact par niveau, avec `AnchorSlider` (ajouté en page 6) | ✅ |
| `Tabs`, `TabPanel` | onglets de la fiche personnage, flèches gauche / droite (page 7) | ✅ |
| `LevelStats`, `SkillCard`, `PsycheCard` | onglet Profile du personnage : stats par niveau avec `AnchorSlider`, compétences, psyches (page 7) | ✅ |
| `ComingSoon` | cadre « coming soon » : onglets Review, Build, Teams (page 7), puis page Guides | ✅ |
| `SiteNav`, `SiteLayout` | mise en page de l'accueil et du login : `GET /api/games` chargé une fois, sidebar des jeux (lien pour un jeu disponible, texte et « Soon » pour un jeu à venir) ; `.nav-link` déplacé dans `global.css` (partagé avec `GameNav`) | ✅ |
| `GameCard` | carte d'un jeu sur l'accueil : « Live » (lien) ou « Coming soon » (pas de lien) (page 8) | ✅ |
| `TierRow`, `TierCard` | ligne d'un tier (lettre en couleur + cartes) et carte de « How we rank » ; couleurs `tier--<tier>` + `tier-swatch` dans `global.css` ; `EntryCard` reçoit `small` et `dimmed`, `SectionHeading` un numéro facultatif, `rarity.js` partagé avec `CategoryPage` (page 9) | ✅ |
| `AccountBenefits`, `FormField` | avantages du compte (accueil et login, en ligne ou en colonne) et champ de formulaire avec son libellé ; `Tabs` reçoit `fill` (onglets en colonnes égales) (page 10) | ✅ |

## À réfléchir avant le passage en français
Les textes MongoDB sont déjà traduisibles (`{ "en": "…" }`), mais pas les colonnes PostgreSQL affichées sur le site : `games.name`, `games.description`, `games.notice`, `categories.name`, `categories.description`, `categories.intro`, `categories.item_name`, `entries.name`, `entries.short_name`. Il faudra choisir une solution avant d'ajouter le français, par exemple une table de traductions, des colonnes par langue, ou ces textes déplacés dans MongoDB.

Même question pour `category_filters.label` (« Element ») et pour `frontend/src/labels.js`. Ce fichier contient, écrits dans le front, les libellés propres à Silver Palace des valeurs stockées en slug (`striker-dps` → « Striker DPS », éléments, identités). Ce sont des textes à traduire, et ils sont propres à un jeu : ils devraient venir des données (règle « un nouveau jeu = des données, pas du code »). Ce fichier est gardé tel quel en attendant la décision sur la traduction.

## Règles pour chaque page
- Ouvrir la maquette de la page avant de coder.
- Tests Vitest + React Testing Library, appels à l'API simulés.
- Vérification de bout en bout (front + back à travers le proxy).
- Résumé dans `journal.md`, et dans la section Accessibilité si la page ajoute une mesure.
