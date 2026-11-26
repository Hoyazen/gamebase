package me.gamebase.model;

import java.io.Serializable;
import java.util.Objects;

import jakarta.persistence.Embeddable;

// Clé primaire composée de la table "favorites" : (user_id, entry_id), contrainte pk_favorites.
// Une fiche ne peut être en favori qu'une fois par utilisateur, c'est la clé qui le garantit.
// @Embeddable : un petit objet rangé dans les colonnes de la table de son propriétaire (Favorite).
// JPA demande pour une clé : Serializable, un constructeur vide, equals et hashCode
// (deux clés avec les mêmes valeurs désignent la même ligne).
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
