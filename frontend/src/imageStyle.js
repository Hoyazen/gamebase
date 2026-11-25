// Passe une image au CSS par une variable : { '--hero-image': 'url("/images/...")' }.
// Le CSS l'utilise avec var(--hero-image, none), derrière son dégradé.
// Sans image, on ne met pas la variable : le CSS garde alors seulement le dégradé.
export function imageVariable(name, url) {
  return url ? { [name]: `url("${url}")` } : undefined
}
