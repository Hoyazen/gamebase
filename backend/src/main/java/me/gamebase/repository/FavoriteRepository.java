package me.gamebase.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import me.gamebase.model.Favorite;
import me.gamebase.model.FavoriteId;

// Accès à la table "favorites". JpaRepository<Favorite, FavoriteId> fournit déjà
// existsById, save et deleteById avec la clé composée (user_id, entry_id).
public interface FavoriteRepository extends JpaRepository<Favorite, FavoriteId> {

    // Les favoris d'un utilisateur, avec leur fiche, sa catégorie et son jeu, en UNE seule requête.
    // JOIN FETCH charge les objets liés dans la même requête : sans lui, chaque favori déclencherait
    // trois requêtes de plus (fiche, catégorie, jeu), le problème dit « N+1 ».
    // Requête JPQL (sur les classes Java, pas sur les tables) : :userId est un paramètre,
    // la valeur n'est jamais collée dans le texte de la requête.
    // Tri : par jeu, par catégorie dans l'ordre du site (position), puis comme les listes
    // (rareté décroissante, sans rareté à la fin, puis nom).
    @Query("""
            SELECT f FROM Favorite f
            JOIN FETCH f.entry e
            JOIN FETCH e.category c
            JOIN FETCH c.game g
            WHERE f.id.userId = :userId
            ORDER BY g.name, c.position, c.id, e.rarity DESC, e.name""")
    List<Favorite> findAllWithEntries(@Param("userId") Long userId);
}
