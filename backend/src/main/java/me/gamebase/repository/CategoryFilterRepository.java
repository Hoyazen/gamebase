package me.gamebase.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import me.gamebase.model.CategoryFilter;

public interface CategoryFilterRepository extends JpaRepository<CategoryFilter, Long> {

    // Tous les filtres d'un jeu en une requête
    List<CategoryFilter> findByCategoryGameIdOrderByPositionAscIdAsc(Long gameId);

    // pour le jeu d'essai
    List<CategoryFilter> findByCategoryId(Long categoryId);
}
