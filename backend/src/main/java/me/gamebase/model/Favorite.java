package me.gamebase.model;

import java.time.Instant;

import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.MapsId;
import jakarta.persistence.Table;

// Un favori : un utilisateur a mis une fiche en favori. Table "favorites" (créée par V1).
// Pas de colonne id : la clé est le couple (user_id, entry_id), voir FavoriteId.
@Entity
@Table(name = "favorites")
public class Favorite {

    @EmbeddedId
    private FavoriteId id;

    // La fiche, pour afficher la liste des favoris (nom, image, catégorie, jeu).
    // @MapsId("entryId") : la colonne entry_id sert à la fois à cette relation et à la clé,
    // elle n'est pas écrite deux fois.
    // Pas de relation vers User : le service ne connaît que l'id de l'utilisateur connecté (le token).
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
