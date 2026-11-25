// Petites fonctions de texte pour les phrases de l'interface (en anglais).

// Ajoute l'article "a" ou "an" devant un mot : "a weapon", "an artefact", "an epiphany".
// Règle simple sur la première lettre (voyelle -> "an"), suffisante pour les noms des catégories.
export function withArticle(word) {
  return /^[aeiou]/i.test(word) ? `an ${word}` : `a ${word}`
}
