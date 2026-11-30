package me.gamebase.service;

import java.time.Clock;
import java.time.Instant;
import java.util.List;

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
}
