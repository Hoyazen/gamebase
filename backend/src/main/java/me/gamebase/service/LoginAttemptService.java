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

// Limite des échecs de connexion, contre la force brute (essayer des milliers de mots de passe).
//
// Règles :
//   - par email : 5 échecs -> connexion refusée pendant 15 minutes après le dernier échec ;
//   - par adresse IP : 20 échecs -> même chose, contre un attaquant qui essaie beaucoup d'emails.
// La clé est l'email TAPÉ, pas le compte : un email inconnu est bloqué de la même façon,
// donc le blocage ne révèle pas si un compte existe.
// Le blocage est temporaire : définitif, il permettrait à n'importe qui de bloquer le compte d'un autre.
//
// Les compteurs sont en mémoire (pas de dépendance, pas de table) : ils sont perdus au redémarrage
// et ne valent que pour une instance du back. Suffisant pour ce site (voir plan-etape-3.md).
@Service
public class LoginAttemptService {

    private static final Logger log = LoggerFactory.getLogger(LoginAttemptService.class);

    static final int MAX_FAILURES_PER_EMAIL = 5;
    static final int MAX_FAILURES_PER_IP = 20;
    // Un échec est oublié 15 minutes après le dernier échec de la même clé
    static final Duration WINDOW = Duration.ofMinutes(15);
    // Taille maximale de la Map : sans limite, un attaquant pourrait la remplir avec des millions
    // d'emails inventés et saturer la mémoire du serveur
    static final int MAX_ENTRIES = 10_000;

    // Préfixes : emails et IP sont rangés dans la même Map sans risque de mélange
    private static final String EMAIL_KEY = "email:";
    private static final String IP_KEY = "ip:";

    // Nombre d'échecs d'une clé et date du dernier échec.
    // record : objet non modifiable, on en crée un nouveau à chaque échec.
    record Failures(int count, Instant lastFailure) {

        boolean isExpired(Instant now) {
            return now.isAfter(lastFailure.plus(WINDOW));
        }
    }

    // ConcurrentHashMap : plusieurs requêtes de connexion peuvent arriver en même temps
    // (une par thread du serveur), une HashMap simple pourrait se corrompre
    private final Map<String, Failures> failures = new ConcurrentHashMap<>();

    // L'horloge est donnée par Spring (TimeConfig) : les tests la remplacent par une horloge
    // qu'ils avancent eux-mêmes, sans attendre 15 vraies minutes
    private final Clock clock;

    public LoginAttemptService(Clock clock) {
        this.clock = clock;
    }

    // Vrai si la connexion doit être refusée tout de suite, sans même vérifier le mot de passe
    public boolean isBlocked(String email, String ip) {
        Instant now = clock.instant();
        // Map pleine, même après nettoyage : on refuse toutes les connexions jusqu'à ce que des entrées
        // expirent (15 minutes au plus). On préfère refuser plutôt que de désactiver la protection.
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

    // Connexion réussie : on oublie les échecs de cet email.
    // Pas ceux de l'IP : un attaquant qui connaît UN bon mot de passe ne doit pas pouvoir remettre
    // son compteur à zéro entre deux séries d'essais sur d'autres comptes.
    public void recordSuccess(String email) {
        failures.remove(EMAIL_KEY + email);
    }

    // Supprime les entrées expirées, toutes les 5 minutes (@Scheduled, activé par @EnableScheduling)
    // et quand la Map est pleine. Sans ce nettoyage, la Map ne ferait que grossir.
    @Scheduled(fixedRate = 5 * 60 * 1000)
    public void removeExpired() {
        Instant now = clock.instant();
        failures.values().removeIf(entry -> entry.isExpired(now));
    }

    // Nombre d'entrées, pour les tests
    int size() {
        return failures.size();
    }

    private boolean isOverLimit(String key, int max, Instant now) {
        Failures entry = failures.get(key);
        return entry != null && !entry.isExpired(now) && entry.count() >= max;
    }

    private void add(String key, Instant now) {
        // Nouvelle clé alors que la Map est pleine : on ne l'ajoute pas (isBlocked refuse déjà tout)
        if (!failures.containsKey(key) && failures.size() >= MAX_ENTRIES) {
            return;
        }
        // compute : lecture et écriture en une seule opération, sans qu'une autre requête
        // puisse modifier la même clé entre les deux
        failures.compute(key, (k, old) -> old == null || old.isExpired(now)
                ? new Failures(1, now)
                : new Failures(old.count() + 1, now));
    }
}
