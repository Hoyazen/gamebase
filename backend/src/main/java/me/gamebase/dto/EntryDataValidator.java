package me.gamebase.dto;

import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;

import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;

// Vérifie le contenu libre d'une fiche : profondeur et taille limitées (CWE-400),
// clés sans "$" ni "." (injection NoSQL), nombres sur 64 bits, chemins d'images valides.
// Le message dit où est l'erreur, jamais la valeur envoyée.
public class EntryDataValidator implements ConstraintValidator<ValidEntryData, Map<String, Object>> {

    static final int MAX_DEPTH = 10;
    static final int MAX_SIZE = 100_000;
    private static final int SIMPLE_VALUE_SIZE = 8;
    private static final Pattern KEY = Pattern.compile("^[A-Za-z0-9_-]{1,64}$");
    private static final Pattern IMAGE = Pattern.compile(ImageRules.REGEX);

    // objet modifiable, partagé par les appels récursifs
    private static final class Size {
        int value;
    }

    @Override
    public boolean isValid(Map<String, Object> data, ConstraintValidatorContext context) {
        // @NotNull s'en charge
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

    // Renvoie le message d'erreur, ou null si tout est valide
    private static String check(Object value, String path, int depth, boolean underImages, Size size) {
        if (value instanceof Map<?, ?> map) {
            if (depth > MAX_DEPTH) {
                return at(path, "is nested too deeply (max " + MAX_DEPTH + " levels)");
            }
            for (Map.Entry<?, ?> field : map.entrySet()) {
                // la clé n'est recopiée dans le message qu'une fois vérifiée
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
        // BigInteger, BigDecimal…
        return at(path, "unsupported value (numbers must fit in 64 bits)");
    }

    private static String tooLarge(Size size) {
        return size.value > MAX_SIZE ? "is too large (max about " + MAX_SIZE + " characters)" : null;
    }

    private static String join(String path, String key) {
        return path.isEmpty() ? key : path + "." + key;
    }

    private static String at(String path, String message) {
        return path.isEmpty() ? message : path + ": " + message;
    }
}
