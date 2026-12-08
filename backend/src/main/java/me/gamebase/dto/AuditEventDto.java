package me.gamebase.dto;

import java.time.Instant;

import me.gamebase.model.AuditAction;
import me.gamebase.model.AuditEvent;

// Un événement du journal, sans id de compte ni de fiche (inutiles au front).
// changedFields : null pour une création ou une suppression.
public record AuditEventDto(
        long id,
        String username,
        AuditAction action,
        String game,
        String category,
        String slug,
        String changedFields,
        Instant createdAt) {

    public static AuditEventDto from(AuditEvent event) {
        return new AuditEventDto(event.getId(), event.getUsername(), event.getAction(), event.getGameSlug(),
                event.getCategorySlug(), event.getEntrySlug(), event.getChangedFields(), event.getCreatedAt());
    }
}
