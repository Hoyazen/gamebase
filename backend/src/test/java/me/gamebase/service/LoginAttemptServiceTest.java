package me.gamebase.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

// Test de la limite des échecs de connexion, sans Spring.
// L'horloge est remplacée par une horloge qu'on avance à la main : pas besoin d'attendre 15 minutes.
class LoginAttemptServiceTest {

    // Horloge de test : renvoie toujours le même instant, jusqu'à ce qu'on appelle advance()
    static class TestClock extends Clock {
        private Instant now = Instant.parse("2026-11-26T10:00:00Z");

        void advance(Duration duration) {
            now = now.plus(duration);
        }

        @Override
        public Instant instant() {
            return now;
        }

        @Override
        public ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return this;
        }
    }

    private static final String EMAIL = "ashley@example.com";
    private static final String IP = "203.0.113.7";

    private TestClock clock;
    private LoginAttemptService service;

    @BeforeEach
    void setUp() {
        clock = new TestClock();
        service = new LoginAttemptService(clock);
    }

    private void fail(String email, String ip, int times) {
        for (int i = 0; i < times; i++) {
            service.recordFailure(email, ip);
        }
    }

    @Test
    void bloqueLEmailAuCinquiemeEchec() {
        fail(EMAIL, IP, 4);
        assertThat(service.isBlocked(EMAIL, IP)).isFalse();

        fail(EMAIL, IP, 1);
        assertThat(service.isBlocked(EMAIL, IP)).isTrue();
        // Bloqué aussi depuis une autre adresse : la limite suit l'email
        assertThat(service.isBlocked(EMAIL, "198.51.100.1")).isTrue();
    }

    @Test
    void debloqueQuinzeMinutesApresLeDernierEchec() {
        fail(EMAIL, IP, 5);

        clock.advance(Duration.ofMinutes(15));
        assertThat(service.isBlocked(EMAIL, IP)).isTrue();

        clock.advance(Duration.ofSeconds(1));
        assertThat(service.isBlocked(EMAIL, IP)).isFalse();
    }

    @Test
    void repartDeZeroApresExpiration() {
        fail(EMAIL, IP, 4);
        clock.advance(Duration.ofMinutes(16));

        // Les 4 anciens échecs sont oubliés : un nouvel échec compte pour 1, pas pour 5
        fail(EMAIL, IP, 1);
        assertThat(service.isBlocked(EMAIL, IP)).isFalse();
    }

    @Test
    void unSuccesEffaceLesEchecsDeLEmail() {
        fail(EMAIL, IP, 4);
        service.recordSuccess(EMAIL);

        fail(EMAIL, IP, 4);
        assertThat(service.isBlocked(EMAIL, IP)).isFalse();
    }

    @Test
    void bloqueLAdresseIpApresVingtEchecsSurDesEmailsDifferents() {
        for (int i = 0; i < 20; i++) {
            service.recordFailure("user" + i + "@example.com", IP);
        }
        // Un email jamais essayé est refusé depuis cette IP...
        assertThat(service.isBlocked("new@example.com", IP)).isTrue();
        // ... mais pas depuis une autre
        assertThat(service.isBlocked("new@example.com", "198.51.100.1")).isFalse();
    }

    @Test
    void bloqueAussiUnEmailQuiNaPasDeCompte() {
        // Le service ne sait pas si l'email a un compte : même traitement, donc rien à deviner
        fail("nobody@example.com", IP, 5);
        assertThat(service.isBlocked("nobody@example.com", IP)).isTrue();
    }

    @Test
    void nettoieLesEntreesExpirees() {
        fail(EMAIL, IP, 1);
        assertThat(service.size()).isEqualTo(2);  // une entrée pour l'email, une pour l'IP

        clock.advance(Duration.ofMinutes(16));
        service.removeExpired();
        assertThat(service.size()).isZero();
    }

    @Test
    void neDepassePasLaTailleMaximaleEtRefuseQuandLaTableEstPleine() {
        // Chaque échec crée deux entrées (email + IP) : on remplit la table avec des IP différentes
        int failures = LoginAttemptService.MAX_ENTRIES / 2 + 100;
        for (int i = 0; i < failures; i++) {
            service.recordFailure("user" + i + "@example.com", "10.0." + (i / 256) + "." + (i % 256));
        }
        assertThat(service.size()).isEqualTo(LoginAttemptService.MAX_ENTRIES);

        // Table pleine d'entrées récentes : toute connexion est refusée
        assertThat(service.isBlocked("someone@example.com", "192.0.2.1")).isTrue();

        // 15 minutes plus tard, les entrées ont expiré : le nettoyage libère la table
        clock.advance(Duration.ofMinutes(16));
        assertThat(service.isBlocked("someone@example.com", "192.0.2.1")).isFalse();
        assertThat(service.size()).isZero();
    }
}
