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

import me.gamebase.dto.ChangePasswordRequest;
import me.gamebase.dto.DeleteAccountRequest;
import me.gamebase.dto.LoginRequest;
import me.gamebase.dto.RegisterRequest;
import me.gamebase.model.User;
import me.gamebase.repository.UserRepository;

@ExtendWith(MockitoExtension.class)
// le hash factice est préparé pour tous les tests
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
        // le constructeur calcule le hash factice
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

        // pas d'exception : même réponse qu'une inscription réussie
        authService.register(new RegisterRequest("other", "ashley@example.com", PASSWORD, true));

        verify(userRepository, never()).save(any());
        // hash calculé quand même (même temps de réponse)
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
        // hash factice : même temps de réponse
        verify(passwordEncoder).matches("wrong", "dummy-hash");
    }

    @Test
    void compteSansMotDePasseNePeutPasSeConnecterAvecLeHashFactice() {
        // Compte sans hash : la connexion échoue toujours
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

    // ----- Changement de mot de passe -----

    private static final String NEW_PASSWORD = "a brand new passphrase";

    @Test
    void changementDeMotDePasseHasheLeNouveauEtAugmenteLaVersionDuToken() {
        User user = existingUser();
        when(userRepository.findById(42L)).thenReturn(Optional.of(user));
        when(passwordEncoder.matches(PASSWORD, "real-hash")).thenReturn(true);
        when(passwordEncoder.encode(NEW_PASSWORD)).thenReturn("new-hash");
        when(jwtService.createToken(user)).thenReturn("new-token");

        String token = authService.changePassword(42L, new ChangePasswordRequest(PASSWORD, NEW_PASSWORD), IP);

        assertThat(user.getPasswordHash()).isEqualTo("new-hash");
        // 0 -> 1 : les tokens créés avant le changement sont refusés
        assertThat(user.getTokenVersion()).isEqualTo(1);
        // Le nouveau token est créé APRÈS le changement, donc avec la nouvelle version
        assertThat(token).isEqualTo("new-token");
        verify(loginAttemptService).recordSuccess("ashley@example.com");
    }

    @Test
    void mauvaisMotDePasseActuelNeChangeRienEtCompteUnEchec() {
        User user = existingUser();
        when(userRepository.findById(42L)).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("wrong", "real-hash")).thenReturn(false);

        assertThatThrownBy(() -> authService.changePassword(42L, new ChangePasswordRequest("wrong", NEW_PASSWORD), IP))
                .isInstanceOf(IncorrectPasswordException.class)
                .extracting("field").isEqualTo("currentPassword");

        assertThat(user.getPasswordHash()).isEqualTo("real-hash");
        assertThat(user.getTokenVersion()).isZero();
        verify(loginAttemptService).recordFailure("ashley@example.com", IP);
        verify(jwtService, never()).createToken(any());
    }

    @Test
    void changementBloqueApresTropDEchecs() {
        when(userRepository.findById(42L)).thenReturn(Optional.of(existingUser()));
        when(loginAttemptService.isBlocked("ashley@example.com", IP)).thenReturn(true);

        assertThatThrownBy(() -> authService.changePassword(42L, new ChangePasswordRequest(PASSWORD, NEW_PASSWORD), IP))
                .isInstanceOf(TooManyAttemptsException.class);
        // Bloqué : le mot de passe n'est même pas comparé
        verify(passwordEncoder, never()).matches(anyString(), anyString());
    }

    // ----- Suppression du compte -----

    @Test
    void suppressionAvecLeBonMotDePasseSupprimeLaLigne() {
        User user = existingUser();
        when(userRepository.findById(42L)).thenReturn(Optional.of(user));
        when(passwordEncoder.matches(PASSWORD, "real-hash")).thenReturn(true);

        authService.deleteAccount(42L, new DeleteAccountRequest(PASSWORD), IP);

        // vraie suppression, favoris en cascade
        verify(userRepository).delete(user);
    }

    @Test
    void suppressionAvecUnMauvaisMotDePasseNeSupprimeRien() {
        when(userRepository.findById(42L)).thenReturn(Optional.of(existingUser()));
        when(passwordEncoder.matches("wrong", "real-hash")).thenReturn(false);

        assertThatThrownBy(() -> authService.deleteAccount(42L, new DeleteAccountRequest("wrong"), IP))
                .isInstanceOf(IncorrectPasswordException.class)
                .extracting("field").isEqualTo("password");

        verify(userRepository, never()).delete(any());
        verify(loginAttemptService).recordFailure("ashley@example.com", IP);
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
