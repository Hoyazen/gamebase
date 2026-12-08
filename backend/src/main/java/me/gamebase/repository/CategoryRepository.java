package me.gamebase.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import me.gamebase.model.Category;

public interface CategoryRepository extends JpaRepository<Category, Long> {

    // "GameSlug" : Spring Data fait la jointure avec games
    Optional<Category> findByGameSlugAndSlug(String gameSlug, String slug);

    // id en second tri, car position n'est pas unique
    List<Category> findByGameIdOrderByPositionAscIdAsc(Long gameId);
}
