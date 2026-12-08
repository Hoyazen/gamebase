package me.gamebase.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import me.gamebase.model.Game;

// Requêtes générées par Spring Data à partir du nom des méthodes, paramètres toujours séparés.
public interface GameRepository extends JpaRepository<Game, Long> {

    // Jeux disponibles d'abord (false avant true), puis par nom
    List<Game> findAllByOrderByComingSoonAscNameAsc();

    Optional<Game> findBySlug(String slug);

    boolean existsBySlug(String slug);
}
