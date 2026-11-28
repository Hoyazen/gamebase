package me.gamebase.model;

import java.time.Instant;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

// Un événement du journal des modifications (table audit_events, V11) :
// qui a créé, modifié ou supprimé quelle fiche, et quand (OWASP A09).
//
// Pas de relation JPA vers User ni vers Entry, seulement leurs ids :
//   - le compte peut être supprimé (la base met alors user_id à NULL), l'événement reste ;
//   - la fiche peut être supprimée, l'événement doit rester.
// Le pseudo et les trois slugs sont recopiés pour cette raison.
// Pas de setter : un événement n'est jamais modifié après sa création.
@Entity
@Table(name = "audit_events")
public class AuditEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long userId;
    private String username;
    @Enumerated(EnumType.STRING)
    private AuditAction action;
    private String gameSlug;
    private String categorySlug;
    private String entrySlug;
    private Long entryId;
    private String changedFields;
    private Instant createdAt;

    protected AuditEvent() {
    }

    public AuditEvent(Long userId, String username, AuditAction action, String gameSlug, String categorySlug,
                      String entrySlug, Long entryId, String changedFields, Instant createdAt) {
        this.userId = userId;
        this.username = username;
        this.action = action;
        this.gameSlug = gameSlug;
        this.categorySlug = categorySlug;
        this.entrySlug = entrySlug;
        this.entryId = entryId;
        this.changedFields = changedFields;
        this.createdAt = createdAt;
    }

    public Long getId() {
        return id;
    }

    public Long getUserId() {
        return userId;
    }

    public String getUsername() {
        return username;
    }

    public AuditAction getAction() {
        return action;
    }

    public String getGameSlug() {
        return gameSlug;
    }

    public String getCategorySlug() {
        return categorySlug;
    }

    public String getEntrySlug() {
        return entrySlug;
    }

    public Long getEntryId() {
        return entryId;
    }

    public String getChangedFields() {
        return changedFields;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
