package me.gamebase.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import me.gamebase.model.CategoryFilter;

// Accès à la table "category_filters".
public interface CategoryFilterRepository extends JpaRepository<CategoryFilter, Long> {

    // Tous les filtres d'un jeu, en une seule requête (plutôt qu'une requête par catégorie) :
    // SELECT f.* FROM category_filters f JOIN categories c ON c.id = f.category_id
    // WHERE c.game_id = ? ORDER BY f.position ASC, f.id ASC
    List<CategoryFilter> findByCategoryGameIdOrderByPositionAscIdAsc(Long gameId);

    // Les filtres d'une catégorie (utilisé par le jeu d'essai pour sa mise à jour)
    List<CategoryFilter> findByCategoryId(Long categoryId);
}
