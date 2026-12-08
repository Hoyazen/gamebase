package me.gamebase.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import me.gamebase.model.TierList;

public interface TierListRepository extends JpaRepository<TierList, Long> {

    // La page n'en affiche qu'une : la plus récente
    Optional<TierList> findFirstByGameIdOrderByUpdatedAtDescIdDesc(Long gameId);

    // pour le lien « Tier list »
    boolean existsByGameId(Long gameId);

    // pour le jeu d'essai
    Optional<TierList> findByGameIdAndTitle(Long gameId, String title);
}
