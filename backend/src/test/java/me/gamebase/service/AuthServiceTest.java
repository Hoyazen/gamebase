package me.gamebase.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.catchThrowable;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

import me.gamebase.dto.LoginRequest;
import me.gamebase.dto.RegisterRequest;
import me.gamebase.model.User;
import me.gamebase.repository.UserRepository;

// Tests unitaires des règles des comptes, sans base ni Spring : tout ce qui entoure le service est simulé.
@ExtendWith(MockitoExtension.class)
// LENIENT : le hash factice est préparé pour tous les tests, même ceux qui ne s'en servent pas
@MockitoSettings(strictness = Strictness.LENIENT)
class AuthServiceTest {

    private static final String IP = "203.0.113.7";
    private static final String PASSWORD = "correct horse battery";

    @Mock
    private UserRepository userRepository;
    @Mock
    private PasswordEncoder passwordEncoder;
    @Mock
    private LoginAttemptService loginAttemptService;
    @Mock
    private JwtService jwtService;

    private AuthService authService;

    @BeforeEach
    void setUp() {
        // Le constructeur calcule le hash factice : on prépare la réponse avant de le créer
        when(passwordEncoder.encode(anyString())).thenReturn("dummy-hash");
        authService = new AuthService(userRepository, passwordEncoder, loginAttemptService, jwtService);
    }

    private static User existingUser() {
        User user = new User("ashley@example.com", "real-hash", "ashley");
        ReflectionTestUtils.setField(user, "id", 42L);
        return user;
    }

    // ----- Inscription -----

    @Test
    void inscriptionEnregistreLEmailEnMinusculesEtLeHashJamaisLeMotDePasse() {
        when(passwordEncoder.encode(PASSWORD)).thenReturn("bcrypt-hash");

        authService.register(new RegisterRequest("Ashley", "  Ashley@Example.COM ", PASSWORD, true));

        ArgumentCaptor<User> saved = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(saved.capture());
        assertThat(saved.getValue().getEmail()).isEqualTo("ashley@example.com");
        assertThat(saved.getValue().getPasswordHash()).isEqualTo("bcrypt-hash").isNotEqualTo(PASSWORD);
        assertThat(saved.getValue().getUsername()).isEqualTo("Ashley");
    }

    @Test
    void inscriptionAvecUnEmailDejaUtiliseNeCreeRienEtNeLeDitPas() {
        when(userRepository.existsByEmail("ashley@example.com")).thenReturn(true);

        // Pas d'exception : le controller renvoie la même réponse qu'une inscription réussie
        authService.register(new RegisterRequest("other", "ashley@example.com", PASSWORD, true));

        verify(userRepository, never()).save(any());
        // Le hash est calculé quand même : même temps de réponse que si l'email était libre
        verify(passwordEncoder).encode(PASSWORD);
    }

    @Test
    void inscriptionAvecUnPseudoPrisRenvoieUnConflit() {
        when(userRepository.existsByUsernameIgnoreCase("ashley")).thenReturn(true);

        assertThatThrownBy(() -> authService.register(
                new RegisterRequest("ashley", "new@example.com", PASSWORD, true)))
                .isInstanceOf(ConflictException.class);
        verify(userRepository, never()).save(any());
    }

    // ----- Connexion -----

    @Test
    void connexionReussieRenvoieLUtilisateurEtLeToken() {
        User user = existingUser();
        when(userRepository.findByEmail("ashley@example.com")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches(PASSWORD, "real-hash")).thenReturn(true);
        when(jwtService.createToken(user)).thenReturn("signed-token");

        AuthService.LoginResult result = authService.login(new LoginRequest("Ashley@Example.com", PASSWORD), IP);

        assertThat(result.token()).isEqualTo("signed-token");
        assertThat(result.user().username()).isEqualTo("ashley");
        verify(loginAttemptService).recordSuccess("ashley@example.com");
    }

    @Test
    void mauvaisMotDePasseEtEmailInconnuDonnentLaMemeErreur() {
        when(userRepository.findByEmail("ashley@example.com")).thenReturn(Optional.of(existingUser()));
        when(userRepository.findByEmail("nobody@example.com")).thenReturn(Optional.empty());

        Throwable wrongPassword = catchThrowable(
                () -> authService.login(new LoginRequest("ashley@example.com", "wrong"), IP));
        Throwable unknownEmail = catchThrowable(
                () -> authService.login(new LoginRequest("nobody@example.com", "wrong"), IP));

        assertThat(wrongPassword).isInstanceOf(InvalidCredentialsException.class);
        assertThat(unknownEmail).isInstanceOf(InvalidCredentialsException.class)
                .hasMessage(wrongPassword.getMessage());
        // Les deux échecs sont comptés
        verify(loginAttemptService).recordFailure("ashley@example.com", IP);
        verify(loginAttemptService).recordFailure("nobody@example.com", IP);
    }

    @Test
    void emailInconnuCalculeQuandMemeBcrypt() {
        when(userRepository.findByEmail("nobody@example.com")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> authService.login(new LoginRequest("nobody@example.com", "wrong"), IP))
                .isInstanceOf(InvalidCredentialsException.class);
        // Comparaison avec le hash factice : même temps de réponse qu'avec un vrai compte
        verify(passwordEncoder).matches("wrong", "dummy-hash");
    }

    @Test
    void compteSansMotDePasseNePeutPasSeConnecterAvecLeHashFactice() {
        // Futur compte Discord : pas de hash. Même si le mot de passe "correspondait" au hash factice,
        // la connexion doit échouer.
        User discordOnly = new User("discord@example.com", null, "discorduser");
        when(userRepository.findByEmail("discord@example.com")).thenReturn(Optional.of(discordOnly));
        when(passwordEncoder.matches(anyString(), any())).thenReturn(true);

        assertThatThrownBy(() -> authService.login(new LoginRequest("discord@example.com", "anything"), IP))
                .isInstanceOf(InvalidCredentialsException.class);
    }

    @Test
    void connexionBloqueeEstRefuseeSansVerifierLeMotDePasse() {
        when(loginAttemptService.isBlocked("ashley@example.com", IP)).thenReturn(true);

        assertThatThrownBy(() -> authService.login(new LoginRequest("ashley@example.com", PASSWORD), IP))
                .isInstanceOf(TooManyAttemptsException.class);
        verify(passwordEncoder, never()).matches(anyString(), anyString());
        verify(jwtService, never()).createToken(any());
    }

    // ----- Token encore valable -----

    @Test
    void tokenRefuseSiLaVersionOuLeRoleNeCorrespondPlus() {
        when(userRepository.findById(42L)).thenReturn(Optional.of(existingUser()));

        assertThat(authService.isTokenStillValid(42L, 0, "USER")).isTrue();
        assertThat(authService.isTokenStillValid(42L, 1, "USER")).isFalse();    // version dépassée
        assertThat(authService.isTokenStillValid(42L, 0, "ADMIN")).isFalse();   // rôle modifié
    }

    @Test
    void tokenRefuseSiLeCompteNExistePlus() {
        when(userRepository.findById(42L)).thenReturn(Optional.empty());
        assertThat(authService.isTokenStillValid(42L, 0, "USER")).isFalse();
    }
}
