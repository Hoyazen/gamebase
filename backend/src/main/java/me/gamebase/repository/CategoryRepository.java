package me.gamebase.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import me.gamebase.model.Category;

// Accès à la table "categories".
public interface CategoryRepository extends JpaRepository<Category, Long> {

    // "GameSlug" = le champ slug de l'objet game : Spring Data fait la jointure tout seul.
    // SELECT c.* FROM categories c JOIN games g ON g.id = c.game_id
    // WHERE g.slug = ? AND c.slug = ?
    // Exemple : la catégorie "weapons" du jeu "silver-palace".
    Optional<Category> findByGameSlugAndSlug(String gameSlug, String slug);
}
