package me.gamebase.model;

import java.time.Instant;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

// Un événement du journal (qui a modifié quelle fiche, et quand).
// Ids et slugs recopiés sans relation JPA : l'événement reste si le compte ou la fiche disparaît.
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
