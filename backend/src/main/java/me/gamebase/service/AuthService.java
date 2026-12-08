package me.gamebase.service;

import java.util.Locale;
import java.util.Optional;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import me.gamebase.dto.ChangePasswordRequest;
import me.gamebase.dto.DeleteAccountRequest;
import me.gamebase.dto.LoginRequest;
import me.gamebase.dto.RegisterRequest;
import me.gamebase.dto.UserDto;
import me.gamebase.model.User;
import me.gamebase.repository.UserRepository;

// Comptes : inscription, connexion, mot de passe, suppression.
@Service
public class AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthService.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final LoginAttemptService loginAttemptService;
    private final JwtService jwtService;

    // Hash factice : BCrypt tourne même si l'email est inconnu, le temps de réponse ne trahit rien
    private final String dummyHash;

    // L'utilisateur pour le front, le token pour le cookie
    public record LoginResult(UserDto user, String token) {
    }

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder,
            LoginAttemptService loginAttemptService, JwtService jwtService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.loginAttemptService = loginAttemptService;
        this.jwtService = jwtService;
        this.dummyHash = passwordEncoder.encode(UUID.randomUUID().toString());
    }

    // Ne renvoie rien : même réponse que l'email soit libre ou déjà utilisé
    @Transactional
    public void register(RegisterRequest request) {
        // Le pseudo est public, on peut dire qu'il est pris
        if (userRepository.existsByUsernameIgnoreCase(request.username())) {
            throw new ConflictException("This username is already taken.");
        }

        String email = normalizeEmail(request.email());
        // Hash calculé dans tous les cas, pour un temps de réponse identique
        String passwordHash = passwordEncoder.encode(request.password());

        if (userRepository.existsByEmail(email)) {
            // Rien n'est créé, sans erreur. Plus tard : prévenir le titulaire par email.
            log.info("Inscription demandée avec un email déjà utilisé : aucun compte créé");
            return;
        }
        userRepository.save(new User(email, passwordHash, request.username()));
    }

    public LoginResult login(LoginRequest request, String ip) {
        String email = normalizeEmail(request.email());

        // Refus même avec le bon mot de passe, sinon le blocage ne sert à rien
        if (loginAttemptService.isBlocked(email, ip)) {
            log.warn("Connexion bloquée (trop d'échecs) : email={} ip={}", email, ip);
            throw new TooManyAttemptsException();
        }

        Optional<User> user = userRepository.findByEmail(email);
        // Compte inconnu ou sans mot de passe : on compare quand même, au hash factice
        String hash = user.map(User::getPasswordHash).orElse(dummyHash);
        boolean passwordMatches = passwordEncoder.matches(request.password(), hash);

        if (user.isEmpty() || user.get().getPasswordHash() == null || !passwordMatches) {
            loginAttemptService.recordFailure(email, ip);
            // jamais le mot de passe dans les logs
            log.warn("Échec de connexion : email={} ip={}", email, ip);
            throw new InvalidCredentialsException();
        }

        loginAttemptService.recordSuccess(email);
        return new LoginResult(UserDto.from(user.get()), jwtService.createToken(user.get()));
    }

    @Transactional(readOnly = true)
    public UserDto getCurrentUser(long userId) {
        return UserDto.from(findUser(userId));
    }

    // Mot de passe actuel exigé (ordinateur resté connecté). Renvoie le nouveau token.
    @Transactional
    public String changePassword(long userId, ChangePasswordRequest request, String ip) {
        User user = findUser(userId);
        checkPassword(user, request.currentPassword(), ip, "currentPassword");

        // token_version augmente : les autres appareils sont déconnectés. Pas de save(), JPA suit l'entité.
        user.changePassword(passwordEncoder.encode(request.newPassword()));
        log.info("Mot de passe changé : userId={}", userId);
        return jwtService.createToken(user);
    }

    // Vraie suppression (RGPD art. 17). Les favoris partent en cascade, les tokens deviennent invalides.
    @Transactional
    public void deleteAccount(long userId, DeleteAccountRequest request, String ip) {
        User user = findUser(userId);
        checkPassword(user, request.password(), ip, "password");

        userRepository.delete(user);
        // pas l'email d'un compte effacé dans les logs
        log.info("Compte supprimé : userId={}", userId);
    }

    // Mêmes compteurs que la connexion : un token volé ne permet pas de deviner le mot de passe.
    // field : le champ où afficher l'erreur.
    private void checkPassword(User user, String password, String ip, String field) {
        if (loginAttemptService.isBlocked(user.getEmail(), ip)) {
            log.warn("Vérification du mot de passe bloquée (trop d'échecs) : userId={} ip={}", user.getId(), ip);
            throw new TooManyAttemptsException();
        }
        String hash = user.getPasswordHash() != null ? user.getPasswordHash() : dummyHash;
        boolean passwordMatches = passwordEncoder.matches(password, hash);

        if (user.getPasswordHash() == null || !passwordMatches) {
            loginAttemptService.recordFailure(user.getEmail(), ip);
            log.warn("Mot de passe actuel incorrect : userId={} ip={}", user.getId(), ip);
            throw new IncorrectPasswordException(field);
        }
        loginAttemptService.recordSuccess(user.getEmail());
    }

    private User findUser(long userId) {
        // ne devrait pas arriver, TokenVersionConverter a déjà vérifié le compte
        return userRepository.findById(userId)
                .orElseThrow(() -> new NotFoundException("User not found."));
    }

    // Faux si le compte a disparu, si token_version a augmenté ou si le rôle a changé
    @Transactional(readOnly = true)
    public boolean isTokenStillValid(long userId, long tokenVersion, String role) {
        return userRepository.findById(userId)
                .filter(found -> found.getTokenVersion() == tokenVersion)
                .filter(found -> found.getRole().name().equals(role))
                .isPresent();
    }

    // Locale.ROOT : pas de surprise selon la langue du serveur (le "I" turc)
    static String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
