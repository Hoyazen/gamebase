package me.gamebase.dto;

public record DeleteAccountRequest(
        @ValidPassword(minLength = 1)
        String password) {

    // jamais de mot de passe dans les logs
    @Override
    public String toString() {
        return "DeleteAccountRequest[]";
    }
}
