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

// Journal des modifications faites par les admins (OWASP A09).
@Service
public class AuditService {

    private static final Logger log = LoggerFactory.getLogger(AuditService.class);

    // Un an, annoncé dans la Privacy Policy. Period suit le calendrier (années bissextiles).
    static final Period RETENTION = Period.ofYears(1);

    private final AuditEventRepository auditEventRepository;
    private final UserRepository userRepository;
    private final Clock clock;

    public AuditService(AuditEventRepository auditEventRepository, UserRepository userRepository, Clock clock) {
        this.auditEventRepository = auditEventRepository;
        this.userRepository = userRepository;
        this.clock = clock;
    }

    // MANDATORY : appelé dans la transaction de la modification, pour que les deux réussissent ou échouent ensemble
    @Transactional(propagation = Propagation.MANDATORY)
    public void record(long userId, AuditAction action, String game, String category, String slug,
                       Long entryId, String changedFields) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalStateException("Unknown user " + userId));
        auditEventRepository.save(new AuditEvent(userId, user.getUsername(), action, game, category, slug,
                entryId, changedFields, Instant.now(clock)));
    }

    @Transactional(readOnly = true)
    public List<AuditEventDto> recentEvents() {
        return auditEventRepository.findTop50ByOrderByCreatedAtDescIdDesc().stream()
                .map(AuditEventDto::from)
                .toList();
    }

    // Purge nocturne des événements de plus d'un an (heure dans gamebase.audit.purge-cron).
    // Renvoie le nombre supprimé, pour les tests.
    @Scheduled(cron = "${gamebase.audit.purge-cron}", zone = "UTC")
    @Transactional
    public int purgeOldEvents() {
        Instant limit = OffsetDateTime.now(clock).minus(RETENTION).toInstant();
        int deleted = auditEventRepository.deleteOlderThan(limit);
        log.info("Audit purge: {} event(s) older than {} deleted", deleted, limit);
        return deleted;
    }
}
