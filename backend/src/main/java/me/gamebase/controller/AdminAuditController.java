package me.gamebase.controller;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import me.gamebase.dto.AuditEventDto;
import me.gamebase.service.AuditService;

// Journal des modifications des fiches, en lecture seule (admin).
@RestController
public class AdminAuditController {

    private final AuditService auditService;

    public AdminAuditController(AuditService auditService) {
        this.auditService = auditService;
    }

    // Les 50 derniers événements, du plus récent au plus ancien
    @GetMapping("/api/admin/audit")
    public List<AuditEventDto> getRecentEvents() {
        return auditService.recentEvents();
    }
}
