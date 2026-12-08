package me.gamebase.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import me.gamebase.dto.ConsistencyReportDto;
import me.gamebase.service.ConsistencyService;

// Cohérence PostgreSQL / MongoDB (admin). Lecture seule, la correction se fait à la main.
@RestController
public class AdminConsistencyController {

    private final ConsistencyService consistencyService;

    public AdminConsistencyController(ConsistencyService consistencyService) {
        this.consistencyService = consistencyService;
    }

    // Documents Mongo sans fiche, et fiches sans document Mongo
    @GetMapping("/api/admin/consistency")
    public ConsistencyReportDto check() {
        return consistencyService.check();
    }
}
