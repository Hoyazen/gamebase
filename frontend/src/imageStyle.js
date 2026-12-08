// Passe une image au CSS par une variable (petits fonds). Sans image, pas de variable : le dégradé reste seul.
export function imageVariable(name, url) {
  return url ? { [name]: `url("${url}")` } : undefined
}
