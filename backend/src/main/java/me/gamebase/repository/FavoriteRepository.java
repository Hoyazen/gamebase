package me.gamebase.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import me.gamebase.model.Favorite;
import me.gamebase.model.FavoriteId;

public interface FavoriteRepository extends JpaRepository<Favorite, FavoriteId> {

    // JOIN FETCH : fiche, catégorie et jeu en une seule requête (évite le N+1).
    // Tri : jeu, catégorie (position), rareté décroissante, nom.
    @Query("""
            SELECT f FROM Favorite f
            JOIN FETCH f.entry e
            JOIN FETCH e.category c
            JOIN FETCH c.game g
            WHERE f.id.userId = :userId
            ORDER BY g.name, c.position, c.id, e.rarity DESC, e.name""")
    List<Favorite> findAllWithEntries(@Param("userId") Long userId);
}
