package me.gamebase.repository;

import java.util.List;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import me.gamebase.model.TierListItem;

public interface TierListItemRepository extends JpaRepository<TierListItem, Long> {

    // @EntityGraph charge aussi la fiche et sa catégorie, sinon une requête de plus par fiche (N+1)
    @EntityGraph(attributePaths = {"entry", "entry.category"})
    List<TierListItem> findByTierListIdOrderByPositionAscIdAsc(Long tierListId);
}
