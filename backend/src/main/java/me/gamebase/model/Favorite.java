package me.gamebase.model;

import java.time.Instant;

import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.MapsId;
import jakarta.persistence.Table;

// Un favori. Clé composée (user_id, entry_id), voir FavoriteId.
@Entity
@Table(name = "favorites")
public class Favorite {

    @EmbeddedId
    private FavoriteId id;

    // @MapsId : entry_id sert à la fois à la relation et à la clé.
    // Pas de relation vers User, on ne connaît que l'id du token.
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @MapsId("entryId")
    @JoinColumn(name = "entry_id")
    private Entry entry;

    private Instant createdAt;

    protected Favorite() {
    }

    public Favorite(Long userId, Entry entry) {
        this.id = new FavoriteId(userId, entry.getId());
        this.entry = entry;
        this.createdAt = Instant.now();
    }

    public FavoriteId getId() {
        return id;
    }

    public Entry getEntry() {
        return entry;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
