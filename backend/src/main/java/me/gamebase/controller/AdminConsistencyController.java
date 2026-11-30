package me.gamebase.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import me.gamebase.dto.ConsistencyReportDto;
import me.gamebase.service.ConsistencyService;

// Contrôle de cohérence entre PostgreSQL et MongoDB, affiché sur /admin (section « Data consistency »).
// Route sous /api/admin : réservée au rôle ADMIN (SecurityConfig, 401 visiteur, 403 USER).
// Lecture seule : la correction se fait à la main (docs/admin.md).
@RestController
public class AdminConsistencyController {

    private final ConsistencyService consistencyService;

    public AdminConsistencyController(ConsistencyService consistencyService) {
        this.consistencyService = consistencyService;
    }

    // GET /api/admin/consistency -> documents MongoDB sans fiche, fiches sans document MongoDB
    @GetMapping("/api/admin/consistency")
    public ConsistencyReportDto check() {
        return consistencyService.check();
    }
}
