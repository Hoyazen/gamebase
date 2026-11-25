package me.gamebase.repository;

import java.util.Optional;

import org.springframework.data.mongodb.repository.MongoRepository;

import me.gamebase.model.EntryDetail;

// Accès à la collection MongoDB "entry_details".
// MongoRepository fonctionne comme JpaRepository, mais pour MongoDB :
// Spring sait lequel utiliser grâce à l'interface étendue (MongoRepository ou JpaRepository).
public interface EntryDetailRepository extends MongoRepository<EntryDetail, String> {

    // { game: ?, category: ?, slug: ? } : utilise l'index unique uq_entry_details_game_category_slug
    Optional<EntryDetail> findByGameAndCategoryAndSlug(String game, String category, String slug);
}
