package me.gamebase.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;

import me.gamebase.model.EntryDetail;

// Accès à la collection MongoDB "entry_details".
// MongoRepository fonctionne comme JpaRepository, mais pour MongoDB :
// Spring sait lequel utiliser grâce à l'interface étendue (MongoRepository ou JpaRepository).
public interface EntryDetailRepository extends MongoRepository<EntryDetail, String> {

    // { game: ?, category: ?, slug: ? } : utilise l'index unique uq_entry_details_game_category_slug
    Optional<EntryDetail> findByGameAndCategoryAndSlug(String game, String category, String slug);

    // { game: ?, category: ? } : tous les détails d'une catégorie en une seule requête (pour les listes).
    // Utilise aussi l'index unique, dont game et category sont les deux premiers champs.
    List<EntryDetail> findByGameAndCategory(String game, String category);

    // Supprime le détail d'une fiche (suppression par l'admin, compensation d'une création annulée)
    void deleteByGameAndCategoryAndSlug(String game, String category, String slug);

    // Les clés de tous les documents, pour le contrôle de cohérence avec PostgreSQL (admin, 4e).
    // value = "{}" : aucun filtre. fields : « projection », MongoDB ne renvoie que game, category et slug
    // (data reste null) ; un document peut peser jusqu'à 100 Ko, inutile de tout lire.
    // sort : même ordre que la requête PostgreSQL, pour une liste lisible.
    @Query(value = "{}", fields = "{ 'game': 1, 'category': 1, 'slug': 1 }",
           sort = "{ 'game': 1, 'category': 1, 'slug': 1 }")
    List<EntryDetail> findAllKeys();
}
