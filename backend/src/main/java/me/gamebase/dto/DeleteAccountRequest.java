package me.gamebase.dto;

// Corps de DELETE /api/me : le mot de passe est redemandé avant de supprimer le compte.
public record DeleteAccountRequest(
        @ValidPassword(minLength = 1)
        String password) {

    // Jamais de mot de passe dans un log
    @Override
    public String toString() {
        return "DeleteAccountRequest[]";
    }
}
