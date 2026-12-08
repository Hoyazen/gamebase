package me.gamebase.model;

import java.io.Serializable;
import java.util.Objects;

import jakarta.persistence.Embeddable;

// Clé (user_id, entry_id) : une fiche n'est qu'une fois en favori par utilisateur.
// JPA demande Serializable, un constructeur vide, equals et hashCode.
@Embeddable
public class FavoriteId implements Serializable {

    private Long userId;
    private Long entryId;

    protected FavoriteId() {
    }

    public FavoriteId(Long userId, Long entryId) {
        this.userId = userId;
        this.entryId = entryId;
    }

    public Long getUserId() {
        return userId;
    }

    public Long getEntryId() {
        return entryId;
    }

    @Override
    public boolean equals(Object other) {
        return other instanceof FavoriteId id
                && Objects.equals(userId, id.userId)
                && Objects.equals(entryId, id.entryId);
    }

    @Override
    public int hashCode() {
        return Objects.hash(userId, entryId);
    }
}
