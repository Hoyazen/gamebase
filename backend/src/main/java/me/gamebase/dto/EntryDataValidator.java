package me.gamebase.dto;

import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;

import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;

// Vérifie un champ annoté @ValidEntryData : le contenu libre d'une fiche, tel que Jackson l'a lu
// (des Map, des List, des textes, des nombres, des booléens et des null).
//
// Les règles, valables pour tous les jeux et toutes les catégories :
//   - profondeur : au plus MAX_DEPTH niveaux d'objets et de listes ;
//   - taille : au plus MAX_SIZE caractères environ (clés + textes, 8 par nombre ou booléen).
//     Un document énorme ou très imbriqué ne doit pas pouvoir ralentir le serveur ou MongoDB (CWE-400) ;
//   - noms de clés : lettres, chiffres, "_" et "-" seulement. Dans MongoDB, une clé qui commence par "$"
//     est un opérateur ($set, $where) et un "." désigne un chemin (a.b) : on les refuse (injection NoSQL) ;
//   - nombres : Integer, Long ou Double. Un nombre trop grand (BigInteger) serait enregistré en texte
//     par MongoDB sans le dire ;
//   - images : sous une clé "images", chaque texte doit être un chemin d'image du site (ImageRules).
//
// Le message d'erreur dit OÙ est le problème ("levelStats[2].values: …"), jamais la valeur envoyée.
// Le chemin ne contient que des clés déjà vérifiées par KEY : Bean Validation interprète les { } et ${ }
// d'un message, une clé envoyée telle quelle pourrait donc injecter du texte dans ce mécanisme.
public class EntryDataValidator implements ConstraintValidator<ValidEntryData, Map<String, Object>> {

    static final int MAX_DEPTH = 10;
    static final int MAX_SIZE = 100_000;
    private static final int SIMPLE_VALUE_SIZE = 8;
    private static final Pattern KEY = Pattern.compile("^[A-Za-z0-9_-]{1,64}$");
    private static final Pattern IMAGE = Pattern.compile(ImageRules.REGEX);

    // Compte la taille pendant le parcours (un objet, pour être modifié par les appels récursifs)
    private static final class Size {
        int value;
    }

    @Override
    public boolean isValid(Map<String, Object> data, ConstraintValidatorContext context) {
        // Champ absent : c'est @NotNull qui le signale
        if (data == null) {
            return true;
        }
        String error = check(data, "", 1, false, new Size());
        if (error == null) {
            return true;
        }
        context.disableDefaultConstraintViolation();
        context.buildConstraintViolationWithTemplate(error).addConstraintViolation();
        return false;
    }

    // Renvoie le message d'erreur, ou null si la valeur (et tout ce qu'elle contient) est valide.
    //   path        : où se trouve la valeur ("" pour la racine)
    //   depth       : niveau de la valeur (1 pour la racine)
    //   underImages : vrai si la valeur est rangée sous une clé "images"
    private static String check(Object value, String path, int depth, boolean underImages, Size size) {
        if (value instanceof Map<?, ?> map) {
            if (depth > MAX_DEPTH) {
                return at(path, "is nested too deeply (max " + MAX_DEPTH + " levels)");
            }
            for (Map.Entry<?, ?> field : map.entrySet()) {
                // La clé n'est jamais recopiée dans le message tant qu'elle n'est pas vérifiée
                if (!(field.getKey() instanceof String key) || !KEY.matcher(key).matches()) {
                    return at(path, "keys must contain only letters, digits, '_' and '-' (max 64)");
                }
                size.value += key.length();
                String error = check(field.getValue(), join(path, key), depth + 1,
                        underImages || key.equals("images"), size);
                if (error != null) {
                    return error;
                }
            }
            return tooLarge(size);
        }
        if (value instanceof List<?> list) {
            if (depth > MAX_DEPTH) {
                return at(path, "is nested too deeply (max " + MAX_DEPTH + " levels)");
            }
            for (int i = 0; i < list.size(); i++) {
                String error = check(list.get(i), path + "[" + i + "]", depth + 1, underImages, size);
                if (error != null) {
                    return error;
                }
            }
            return tooLarge(size);
        }
        if (value instanceof String text) {
            if (underImages && !IMAGE.matcher(text).matches()) {
                return at(path, ImageRules.MESSAGE);
            }
            size.value += text.length();
            return tooLarge(size);
        }
        if (value == null || value instanceof Boolean || value instanceof Integer
                || value instanceof Long || value instanceof Double) {
            size.value += SIMPLE_VALUE_SIZE;
            return tooLarge(size);
        }
        // BigInteger, BigDecimal, ou un type que Jackson ne produit pas pour du JSON
        return at(path, "unsupported value (numbers must fit in 64 bits)");
    }

    private static String tooLarge(Size size) {
        return size.value > MAX_SIZE ? "is too large (max about " + MAX_SIZE + " characters)" : null;
    }

    private static String join(String path, String key) {
        return path.isEmpty() ? key : path + "." + key;
    }

    // "levelStats[2]: message", ou seulement "message" pour la racine
    private static String at(String path, String message) {
        return path.isEmpty() ? message : path + ": " + message;
    }
}
