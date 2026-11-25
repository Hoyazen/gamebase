package me.gamebase.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import me.gamebase.model.Game;

// Accès à la table "games".
// JpaRepository<Game, Long> fournit déjà save, findById, findAll, delete, ...
// Pour les autres méthodes, Spring Data écrit la requête à partir du nom de la méthode :
// pas de SQL à la main, et les paramètres sont toujours passés à part (pas d'injection SQL).
public interface GameRepository extends JpaRepository<Game, Long> {

    // SELECT ... FROM games ORDER BY coming_soon ASC, name ASC
    // false passe avant true : les jeux disponibles d'abord, puis les jeux à venir, chaque groupe par nom
    List<Game> findAllByOrderByComingSoonAscNameAsc();

    // SELECT ... FROM games WHERE slug = ?
    // Optional : le résultat peut être vide, le service renverra alors une erreur 404
    Optional<Game> findBySlug(String slug);

    // SELECT ... WHERE slug = ? : renvoie seulement vrai ou faux, sans charger le jeu
    boolean existsBySlug(String slug);
}
