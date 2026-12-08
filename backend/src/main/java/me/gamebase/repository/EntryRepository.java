package me.gamebase.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import me.gamebase.dto.EntryKeyDto;
import me.gamebase.model.Entry;

public interface EntryRepository extends JpaRepository<Entry, Long> {

    // Les fiches sans rareté vont à la fin (default_null_ordering=last)
    List<Entry> findByCategoryIdOrderByRarityDescNameAsc(Long categoryId);

    // Un slug n'est unique que dans sa catégorie
    Optional<Entry> findByCategoryIdAndSlug(Long categoryId, String slug);

    // id DESC départage deux fiches sorties le même jour
    Optional<Entry> findFirstByCategoryIdAndReleaseDateIsNotNullOrderByReleaseDateDescIdDesc(Long categoryId);

    // Les trois slugs seulement, pour le contrôle de cohérence
    @Query("""
            SELECT new me.gamebase.dto.EntryKeyDto(g.slug, c.slug, e.slug)
            FROM Entry e JOIN e.category c JOIN c.game g
            ORDER BY g.slug, c.slug, e.slug
            """)
    List<EntryKeyDto> findAllKeys();
}
