package me.gamebase.service;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

// Limite les échecs de connexion (force brute) : 5 par email, 20 par IP, bloqué 15 minutes.
// Clé = email tapé, donc un email inconnu est bloqué pareil. Compteurs en mémoire, perdus au redémarrage.
@Service
public class LoginAttemptService {

    private static final Logger log = LoggerFactory.getLogger(LoginAttemptService.class);

    static final int MAX_FAILURES_PER_EMAIL = 5;
    static final int MAX_FAILURES_PER_IP = 20;
    // compté à partir du dernier échec
    static final Duration WINDOW = Duration.ofMinutes(15);
    // Sinon on pourrait saturer la mémoire avec des emails inventés
    static final int MAX_ENTRIES = 10_000;

    private static final String EMAIL_KEY = "email:";
    private static final String IP_KEY = "ip:";

    record Failures(int count, Instant lastFailure) {

        boolean isExpired(Instant now) {
            return now.isAfter(lastFailure.plus(WINDOW));
        }
    }

    // Plusieurs connexions peuvent arriver en même temps
    private final Map<String, Failures> failures = new ConcurrentHashMap<>();

    private final Clock clock;

    public LoginAttemptService(Clock clock) {
        this.clock = clock;
    }

    public boolean isBlocked(String email, String ip) {
        Instant now = clock.instant();
        // Map pleine : on refuse tout plutôt que de désactiver la protection
        if (failures.size() >= MAX_ENTRIES) {
            removeExpired();
            if (failures.size() >= MAX_ENTRIES) {
                log.warn("Table des échecs de connexion pleine ({} entrées) : connexions refusées", MAX_ENTRIES);
                return true;
            }
        }
        return isOverLimit(EMAIL_KEY + email, MAX_FAILURES_PER_EMAIL, now)
                || isOverLimit(IP_KEY + ip, MAX_FAILURES_PER_IP, now);
    }

    public void recordFailure(String email, String ip) {
        Instant now = clock.instant();
        add(EMAIL_KEY + email, now);
        add(IP_KEY + ip, now);
    }

    // On garde le compteur de l'IP : un bon mot de passe ne doit pas le remettre à zéro
    public void recordSuccess(String email) {
        failures.remove(EMAIL_KEY + email);
    }

    // Nettoyage toutes les 5 minutes
    @Scheduled(fixedRate = 5 * 60 * 1000)
    public void removeExpired() {
        Instant now = clock.instant();
        failures.values().removeIf(entry -> entry.isExpired(now));
    }

    // pour les tests
    int size() {
        return failures.size();
    }

    private boolean isOverLimit(String key, int max, Instant now) {
        Failures entry = failures.get(key);
        return entry != null && !entry.isExpired(now) && entry.count() >= max;
    }

    private void add(String key, Instant now) {
        // Map pleine : isBlocked refuse déjà tout
        if (!failures.containsKey(key) && failures.size() >= MAX_ENTRIES) {
            return;
        }
        // compute : lecture et écriture atomiques
        failures.compute(key, (k, old) -> old == null || old.isExpired(now)
                ? new Failures(1, now)
                : new Failures(old.count() + 1, now));
    }
}
