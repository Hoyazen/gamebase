package me.gamebase.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import me.gamebase.model.TierListTier;

// Accès à la table "tier_list_tiers".
public interface TierListTierRepository extends JpaRepository<TierListTier, Long> {

    // Les libellés des tiers d'une tier list. Pas de tri ici : c'est l'ordre de l'enum Tier
    // (SSS, S, A, …) qui donne l'ordre d'affichage, pas l'ordre alphabétique de la colonne.
    List<TierListTier> findByTierListId(Long tierListId);
}
