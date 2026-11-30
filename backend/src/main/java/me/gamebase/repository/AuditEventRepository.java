package me.gamebase.repository;

import java.time.Instant;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import me.gamebase.model.AuditEvent;

// Accès à la table audit_events. Le service n'ajoute que des lignes : aucune méthode du code
// ne modifie un événement, et seule la purge automatique (plus d'un an) en supprime.
public interface AuditEventRepository extends JpaRepository<AuditEvent, Long> {

    // Purge (RGPD, conservation limitée à un an) : DELETE FROM audit_events WHERE created_at < ?
    // Une seule requête, qui utilise l'index idx_audit_events_created_at. Une méthode dérivée
    // (deleteByCreatedAtBefore) chargerait d'abord chaque ligne en mémoire pour la supprimer une par une.
    // @Modifying : la requête modifie la base, Spring renvoie le nombre de lignes supprimées.
    // :limit est un paramètre, jamais collé dans la requête.
    @Modifying
    @Query("DELETE FROM AuditEvent e WHERE e.createdAt < :limit")
    int deleteOlderThan(@Param("limit") Instant limit);

    // Les événements d'une fiche, du plus ancien au plus récent (tests)
    List<AuditEvent> findByGameSlugAndCategorySlugAndEntrySlugOrderByIdAsc(
            String gameSlug, String categorySlug, String entrySlug);

    // Les 50 derniers événements, du plus récent au plus ancien (section « Recent changes » de /admin).
    // Requête dérivée du nom : "Top50" donne LIMIT 50, "OrderByCreatedAtDesc" utilise l'index
    // idx_audit_events_created_at (V11). L'id départage deux événements de la même date.
    List<AuditEvent> findTop50ByOrderByCreatedAtDescIdDesc();
}
