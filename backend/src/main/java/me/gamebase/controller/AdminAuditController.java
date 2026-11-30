package me.gamebase.controller;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import me.gamebase.dto.AuditEventDto;
import me.gamebase.service.AuditService;

// Journal des modifications des fiches, pour la section « Recent changes » de /admin.
// Route sous /api/admin : réservée au rôle ADMIN (SecurityConfig, 401 visiteur, 403 USER).
// Lecture seule : aucune route ne modifie ni ne supprime un événement.
@RestController
public class AdminAuditController {

    private final AuditService auditService;

    public AdminAuditController(AuditService auditService) {
        this.auditService = auditService;
    }

    // GET /api/admin/audit -> les 50 derniers événements, du plus récent au plus ancien
    @GetMapping("/api/admin/audit")
    public List<AuditEventDto> getRecentEvents() {
        return auditService.recentEvents();
    }
}
