package me.gamebase.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import me.gamebase.model.TierList;

// Accès à la table "tier_lists".
public interface TierListRepository extends JpaRepository<TierList, Long> {

    // La tier list la plus récente d'un jeu (la page n'en affiche qu'une) :
    // SELECT ... FROM tier_lists WHERE game_id = ? ORDER BY updated_at DESC, id DESC LIMIT 1
    // (id DESC départage deux tier lists mises à jour au même moment : la dernière créée gagne)
    Optional<TierList> findFirstByGameIdOrderByUpdatedAtDescIdDesc(Long gameId);

    // Le jeu a-t-il au moins une tier list ? (lien « Tier list » de la sidebar)
    // SELECT ... WHERE game_id = ? LIMIT 1 : PostgreSQL s'arrête à la première ligne trouvée
    boolean existsByGameId(Long gameId);

    // La tier list d'un jeu par son titre (utilisé par le jeu d'essai pour sa mise à jour)
    Optional<TierList> findByGameIdAndTitle(Long gameId, String title);
}
