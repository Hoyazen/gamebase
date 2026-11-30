package me.gamebase.service;

import java.time.Clock;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.Period;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import me.gamebase.dto.AuditEventDto;
import me.gamebase.model.AuditAction;
import me.gamebase.model.AuditEvent;
import me.gamebase.model.User;
import me.gamebase.repository.AuditEventRepository;
import me.gamebase.repository.UserRepository;

// Journal des modifications faites par les admins (table audit_events, OWASP A09).
@Service
public class AuditService {

    private static final Logger log = LoggerFactory.getLogger(AuditService.class);

    // Durée de conservation du journal, annoncée dans la Privacy Policy (RGPD, article 5 :
    // limitation de la conservation). Period (et pas Duration) : « un an » suit le calendrier,
    // le 29 février 2028 moins un an donne le 28 février 2027.
    static final Period RETENTION = Period.ofYears(1);

    private final AuditEventRepository auditEventRepository;
    private final UserRepository userRepository;
    private final Clock clock;

    public AuditService(AuditEventRepository auditEventRepository, UserRepository userRepository, Clock clock) {
        this.auditEventRepository = auditEventRepository;
        this.userRepository = userRepository;
        this.clock = clock;
    }

    // Enregistre un événement.
    // MANDATORY : la méthode doit être appelée DANS la transaction de la modification, sinon Spring
    // lance une exception. La modification et sa trace sont donc validées ou annulées ensemble :
    // il ne peut pas y avoir de changement sans trace, ni de trace d'un changement annulé.
    // Le pseudo est recopié depuis le compte (l'id vient du token, le pseudo de la base).
    @Transactional(propagation = Propagation.MANDATORY)
    public void record(long userId, AuditAction action, String game, String category, String slug,
                       Long entryId, String changedFields) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalStateException("Unknown user " + userId));
        auditEventRepository.save(new AuditEvent(userId, user.getUsername(), action, game, category, slug,
                entryId, changedFields, Instant.now(clock)));
    }

    // Les 50 derniers événements, du plus récent au plus ancien, en DTO (jamais l'entité)
    @Transactional(readOnly = true)
    public List<AuditEventDto> recentEvents() {
        return auditEventRepository.findTop50ByOrderByCreatedAtDescIdDesc().stream()
                .map(AuditEventDto::from)
                .toList();
    }

    // Purge : supprime les événements de plus d'un an et écrit leur nombre dans les logs.
    // Lancée chaque nuit par Spring (@Scheduled, activé par @EnableScheduling dans GamebaseApplication).
    // L'heure est réglée dans application.properties (gamebase.audit.purge-cron), en UTC comme le reste
    // des dates de l'application. Un cron mal écrit empêche le back de démarrer : l'erreur se voit tout de suite.
    // @Transactional : la requête DELETE (@Modifying) doit tourner dans une transaction. Spring passe par
    // le proxy du service pour lancer la tâche, donc la transaction s'applique aussi ici.
    // Renvoie le nombre d'événements supprimés (utile aux tests).
    @Scheduled(cron = "${gamebase.audit.purge-cron}", zone = "UTC")
    @Transactional
    public int purgeOldEvents() {
        // La Clock de l'application (UTC) : les tests la remplacent par une horloge fixe
        Instant limit = OffsetDateTime.now(clock).minus(RETENTION).toInstant();
        int deleted = auditEventRepository.deleteOlderThan(limit);
        log.info("Audit purge: {} event(s) older than {} deleted", deleted, limit);
        return deleted;
    }
}
