package me.gamebase.model;

import java.time.Instant;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

// Un compte. Ne sort jamais de l'API (UserDto, sans le hash).
@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // toujours en minuscules
    private String email;
    // hash BCrypt ; null pour un futur compte Discord seul
    private String passwordHash;
    private String username;
    // "USER" / "ADMIN" plutôt qu'un numéro
    @Enumerated(EnumType.STRING)
    private Role role = Role.USER;
    // prévu pour plus tard
    private String discordId;
    private Instant createdAt;
    // l'augmenter révoque tous les tokens du compte
    private int tokenVersion = 0;

    protected User() {
    }

    public User(String email, String passwordHash, String username) {
        this.email = email;
        this.passwordHash = passwordHash;
        this.username = username;
        // Hibernate envoie toutes les colonnes à l'INSERT : le DEFAULT de la base ne servirait pas
        this.createdAt = Instant.now();
    }

    public Long getId() {
        return id;
    }

    public String getEmail() {
        return email;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public String getUsername() {
        return username;
    }

    public Role getRole() {
        return role;
    }

    public String getDiscordId() {
        return discordId;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public int getTokenVersion() {
        return tokenVersion;
    }

    // token_version augmente : les tokens existants sont refusés
    public void changePassword(String newPasswordHash) {
        this.passwordHash = newPasswordHash;
        this.tokenVersion++;
    }
}
