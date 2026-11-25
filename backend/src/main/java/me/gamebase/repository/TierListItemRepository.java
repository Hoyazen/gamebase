package me.gamebase.repository;

import java.util.List;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import me.gamebase.model.TierListItem;

// Accès à la table "tier_list_items".
public interface TierListItemRepository extends JpaRepository<TierListItem, Long> {

    // Les fiches d'une tier list, dans leur ordre d'affichage :
    // SELECT ... WHERE tier_list_id = ? ORDER BY position ASC, id ASC
    //
    // @EntityGraph : charge aussi la fiche et sa catégorie dans la même requête (JOIN).
    // Sans lui, entry et category étant LAZY, Hibernate ferait une requête de plus par fiche
    // au moment où le service lit son nom et sa catégorie (problème dit « N+1 requêtes ») :
    // 13 personnages = 1 + 13 + 1 requêtes au lieu d'une seule.
    @EntityGraph(attributePaths = {"entry", "entry.category"})
    List<TierListItem> findByTierListIdOrderByPositionAscIdAsc(Long tierListId);
}
