package me.gamebase.repository;

import java.time.Instant;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import me.gamebase.model.AuditEvent;

// Le journal ne fait que grandir : seule la purge annuelle supprime des lignes.
public interface AuditEventRepository extends JpaRepository<AuditEvent, Long> {

    // Un seul DELETE (une méthode dérivée chargerait chaque ligne avant de la supprimer)
    @Modifying
    @Query("DELETE FROM AuditEvent e WHERE e.createdAt < :limit")
    int deleteOlderThan(@Param("limit") Instant limit);

    // pour les tests
    List<AuditEvent> findByGameSlugAndCategorySlugAndEntrySlugOrderByIdAsc(
            String gameSlug, String categorySlug, String entrySlug);

    // id en second tri pour départager deux événements à la même date
    List<AuditEvent> findTop50ByOrderByCreatedAtDescIdDesc();
}
