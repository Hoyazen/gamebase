package me.gamebase.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.mongodb.repository.MongoRepository;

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
}
