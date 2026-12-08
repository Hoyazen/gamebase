package me.gamebase.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;

import me.gamebase.model.EntryDetail;

public interface EntryDetailRepository extends MongoRepository<EntryDetail, String> {

    Optional<EntryDetail> findByGameAndCategoryAndSlug(String game, String category, String slug);

    // Tous les détails d'une catégorie en une requête (pour les listes)
    List<EntryDetail> findByGameAndCategory(String game, String category);

    void deleteByGameAndCategoryAndSlug(String game, String category, String slug);

    // Clés seulement (projection), pour le contrôle de cohérence : inutile de lire data
    @Query(value = "{}", fields = "{ 'game': 1, 'category': 1, 'slug': 1 }",
           sort = "{ 'game': 1, 'category': 1, 'slug': 1 }")
    List<EntryDetail> findAllKeys();
}
