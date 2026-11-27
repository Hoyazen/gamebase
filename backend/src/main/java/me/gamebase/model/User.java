package me.gamebase.model;

import java.time.Instant;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

// Un compte utilisateur. Une instance = une ligne de la table "users".
// Cette entité ne sort jamais de l'API : le controller renvoie un UserDto, sans le hash du mot de passe.
@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Toujours en minuscules (mis en forme par AuthService, vérifié par chk_users_email_lowercase)
    private String email;
    // Hash BCrypt, jamais le mot de passe lui-même. Vide pour un futur compte Discord seul.
    private String passwordHash;
    private String username;
    // EnumType.STRING : la base contient "USER" ou "ADMIN", pas un numéro (0, 1) qui changerait
    // de sens si on réordonnait l'enum
    @Enumerated(EnumType.STRING)
    private Role role = Role.USER;
    // Connexion Discord, prévue plus tard
    private String discordId;
    private Instant createdAt;
    // Recopiée dans chaque token ; l'augmenter révoque tous les tokens du compte (V10)
    private int tokenVersion = 0;

    // Constructeur vide obligatoire pour JPA
    protected User() {
    }

    public User(String email, String passwordHash, String username) {
        this.email = email;
        this.passwordHash = passwordHash;
        this.username = username;
        // La base a aussi DEFAULT now(), mais Hibernate envoie toutes les colonnes à l'INSERT :
        // on donne donc la date ici, pour qu'elle soit connue sans relire la ligne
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

    // Nouveau mot de passe (déjà hashé par le service). token_version augmente en même temps :
    // tous les tokens créés avant ce changement sont refusés (autres appareils déconnectés).
    public void changePassword(String newPasswordHash) {
        this.passwordHash = newPasswordHash;
        this.tokenVersion++;
    }
}
