package me.gamebase.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import me.gamebase.model.AuditEvent;

// Accès à la table audit_events. Le service n'ajoute que des lignes : aucune méthode du code
// ne modifie ni ne supprime un événement.
public interface AuditEventRepository extends JpaRepository<AuditEvent, Long> {

    // Les événements d'une fiche, du plus ancien au plus récent (tests ; la page admin viendra en 4d)
    List<AuditEvent> findByGameSlugAndCategorySlugAndEntrySlugOrderByIdAsc(
            String gameSlug, String categorySlug, String entrySlug);
}
