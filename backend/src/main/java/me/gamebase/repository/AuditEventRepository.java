package me.gamebase.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import me.gamebase.model.AuditEvent;

// Accès à la table audit_events. Le service n'ajoute que des lignes : aucune méthode du code
// ne modifie ni ne supprime un événement.
public interface AuditEventRepository extends JpaRepository<AuditEvent, Long> {

    // Les événements d'une fiche, du plus ancien au plus récent (tests)
    List<AuditEvent> findByGameSlugAndCategorySlugAndEntrySlugOrderByIdAsc(
            String gameSlug, String categorySlug, String entrySlug);

    // Les 50 derniers événements, du plus récent au plus ancien (section « Recent changes » de /admin).
    // Requête dérivée du nom : "Top50" donne LIMIT 50, "OrderByCreatedAtDesc" utilise l'index
    // idx_audit_events_created_at (V11). L'id départage deux événements de la même date.
    List<AuditEvent> findTop50ByOrderByCreatedAtDescIdDesc();
}
