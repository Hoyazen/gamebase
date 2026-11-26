package me.gamebase.service;

import java.util.Locale;
import java.util.Optional;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import me.gamebase.dto.LoginRequest;
import me.gamebase.dto.RegisterRequest;
import me.gamebase.dto.UserDto;
import me.gamebase.model.User;
import me.gamebase.repository.UserRepository;

// Règles métier des comptes : inscription, connexion, utilisateur connecté.
// Le controller s'occupe de la partie HTTP (cookie, adresse IP), ce service n'en sait rien.
@Service
public class AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthService.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final LoginAttemptService loginAttemptService;
    private final JwtService jwtService;

    // Hash d'un mot de passe aléatoire que personne ne connaît. Quand l'email est inconnu,
    // on vérifie quand même le mot de passe contre ce hash : BCrypt prend le même temps
    // (environ 0,1 s) dans les deux cas, donc la durée de la réponse ne révèle pas si le compte existe.
    private final String dummyHash;

    // Résultat d'une connexion : l'utilisateur pour le front, le token pour le cookie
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

    // Inscription. Ne renvoie rien : la réponse est la même que l'email soit libre ou déjà utilisé.
    @Transactional
    public void register(RegisterRequest request) {
        // Le pseudo est public (affiché sur le site) : dire qu'il est pris ne révèle rien de secret
        if (userRepository.existsByUsernameIgnoreCase(request.username())) {
            throw new ConflictException("This username is already taken.");
        }

        String email = normalizeEmail(request.email());
        // Le hash est calculé AVANT de regarder l'email, dans tous les cas :
        // la réponse prend donc le même temps, que l'email soit libre ou non
        String passwordHash = passwordEncoder.encode(request.password());

        if (userRepository.existsByEmail(email)) {
            // Rien n'est créé et aucune erreur n'est renvoyée (voir plan-etape-3.md).
            // Plus tard, avec l'envoi d'emails : prévenir le titulaire qu'il a déjà un compte.
            log.info("Inscription demandée avec un email déjà utilisé : aucun compte créé");
            return;
        }
        userRepository.save(new User(email, passwordHash, request.username()));
    }

    // Connexion. ip : adresse de la connexion, lue par le controller (request.getRemoteAddr()).
    public LoginResult login(LoginRequest request, String ip) {
        String email = normalizeEmail(request.email());

        // Bloqué : refus immédiat, même avec le bon mot de passe (sinon le blocage ne servirait à rien)
        if (loginAttemptService.isBlocked(email, ip)) {
            log.warn("Connexion bloquée (trop d'échecs) : email={} ip={}", email, ip);
            throw new TooManyAttemptsException();
        }

        Optional<User> user = userRepository.findByEmail(email);
        // Email inconnu, ou compte sans mot de passe (futur compte Discord) : on compare avec le hash
        // factice, pour que BCrypt soit toujours calculé (même temps de réponse)
        String hash = user.map(User::getPasswordHash).orElse(dummyHash);
        boolean passwordMatches = passwordEncoder.matches(request.password(), hash);

        // Les trois conditions : le compte existe, il a un vrai mot de passe, et c'est le bon
        if (user.isEmpty() || user.get().getPasswordHash() == null || !passwordMatches) {
            loginAttemptService.recordFailure(email, ip);
            // Dans les logs pour repérer une attaque ; jamais le mot de passe
            log.warn("Échec de connexion : email={} ip={}", email, ip);
            // Même exception, donc même message, que l'email existe ou non
            throw new InvalidCredentialsException();
        }

        loginAttemptService.recordSuccess(email);
        return new LoginResult(UserDto.from(user.get()), jwtService.createToken(user.get()));
    }

    // GET /api/me : l'id vient du token, déjà vérifié par Spring Security
    @Transactional(readOnly = true)
    public UserDto getCurrentUser(long userId) {
        return userRepository.findById(userId)
                .map(UserDto::from)
                .orElseThrow(() -> new NotFoundException("User not found."));
    }

    // Appelée à chaque requête connectée (TokenVersionConverter) : le token est-il encore valable ?
    // Faux si le compte a été supprimé, si token_version a augmenté (changement de mot de passe…),
    // ou si le rôle a changé depuis la création du token.
    @Transactional(readOnly = true)
    public boolean isTokenStillValid(long userId, long tokenVersion, String role) {
        return userRepository.findById(userId)
                .filter(found -> found.getTokenVersion() == tokenVersion)
                .filter(found -> found.getRole().name().equals(role))
                .isPresent();
    }

    // "  Bob@Mail.COM " -> "bob@mail.com".
    // Locale.ROOT : la mise en minuscules ne dépend pas de la langue du serveur
    // (en turc, "I".toLowerCase() donnerait un "ı" sans point).
    static String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
