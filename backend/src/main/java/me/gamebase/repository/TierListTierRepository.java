package me.gamebase.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import me.gamebase.model.TierListTier;

public interface TierListTierRepository extends JpaRepository<TierListTier, Long> {

    // Pas de tri : c'est l'ordre de l'enum Tier qui compte
    List<TierListTier> findByTierListId(Long tierListId);
}
