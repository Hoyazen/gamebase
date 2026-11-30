package me.gamebase.dto;

import java.time.Instant;

import me.gamebase.model.AuditAction;
import me.gamebase.model.AuditEvent;

// Un événement du journal, tel que la page /admin l'affiche (GET /api/admin/audit).
// Pas d'id de compte ni d'id de fiche : le front n'en a pas besoin (minimisation des données).
// username : le pseudo recopié au moment de l'action, gardé même si le compte a été supprimé depuis.
// changedFields : les noms des champs modifiés ("name, data"), null pour une création ou une suppression.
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
