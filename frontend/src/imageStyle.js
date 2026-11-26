// Passe une image au CSS par une variable : { '--card-image': 'url("/images/...")' }.
// Le CSS l'utilise avec var(--card-image, none), derrière son dégradé.
// Sert aux petits fonds (cartes de l'accueil, sidebar). Les grands fonds des heros sont
// de vraies images (HeroBackground), pour être téléchargés en priorité.
// Sans image, on ne met pas la variable : le CSS garde alors seulement le dégradé.
export function imageVariable(name, url) {
  return url ? { [name]: `url("${url}")` } : undefined
}
