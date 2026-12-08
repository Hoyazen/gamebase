package me.gamebase.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import me.gamebase.dto.AdminEntryDto;
import me.gamebase.dto.EntryCreateRequest;
import me.gamebase.dto.EntryUpdateRequest;
import me.gamebase.service.AdminEntryService;

// CRUD des fiches, réservé au rôle ADMIN. L'id de l'admin vient du token, pour le journal.
@RestController
@RequestMapping("/api/admin/games/{game}/{category}")
public class AdminEntryController {

    private final AdminEntryService adminEntryService;

    public AdminEntryController(AdminEntryService adminEntryService) {
        this.adminEntryService = adminEntryService;
    }

    @GetMapping("/{slug}")
    public AdminEntryDto getEntry(
            @PathVariable @Size(max = SlugRules.MAX) @Pattern(regexp = SlugRules.REGEX, message = SlugRules.MESSAGE) String game,
            @PathVariable @Size(max = SlugRules.MAX) @Pattern(regexp = SlugRules.REGEX, message = SlugRules.MESSAGE) String category,
            @PathVariable @Size(max = SlugRules.MAX) @Pattern(regexp = SlugRules.REGEX, message = SlugRules.MESSAGE) String slug) {
        return adminEntryService.getEntry(game, category, slug);
    }

    // 201, ou 409 si le slug est déjà pris
    @PostMapping
    public ResponseEntity<AdminEntryDto> createEntry(@AuthenticationPrincipal Jwt jwt,
            @PathVariable @Size(max = SlugRules.MAX) @Pattern(regexp = SlugRules.REGEX, message = SlugRules.MESSAGE) String game,
            @PathVariable @Size(max = SlugRules.MAX) @Pattern(regexp = SlugRules.REGEX, message = SlugRules.MESSAGE) String category,
            @Valid @RequestBody EntryCreateRequest request) {
        AdminEntryDto created = adminEntryService.createEntry(CurrentUser.id(jwt), game, category, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    // 409 si la fiche a changé depuis l'ouverture du formulaire
    @PutMapping("/{slug}")
    public AdminEntryDto updateEntry(@AuthenticationPrincipal Jwt jwt,
            @PathVariable @Size(max = SlugRules.MAX) @Pattern(regexp = SlugRules.REGEX, message = SlugRules.MESSAGE) String game,
            @PathVariable @Size(max = SlugRules.MAX) @Pattern(regexp = SlugRules.REGEX, message = SlugRules.MESSAGE) String category,
            @PathVariable @Size(max = SlugRules.MAX) @Pattern(regexp = SlugRules.REGEX, message = SlugRules.MESSAGE) String slug,
            @Valid @RequestBody EntryUpdateRequest request) {
        return adminEntryService.updateEntry(CurrentUser.id(jwt), game, category, slug, request);
    }

    // Favoris et tier lists suivent en cascade
    @DeleteMapping("/{slug}")
    public ResponseEntity<Void> deleteEntry(@AuthenticationPrincipal Jwt jwt,
            @PathVariable @Size(max = SlugRules.MAX) @Pattern(regexp = SlugRules.REGEX, message = SlugRules.MESSAGE) String game,
            @PathVariable @Size(max = SlugRules.MAX) @Pattern(regexp = SlugRules.REGEX, message = SlugRules.MESSAGE) String category,
            @PathVariable @Size(max = SlugRules.MAX) @Pattern(regexp = SlugRules.REGEX, message = SlugRules.MESSAGE) String slug) {
        adminEntryService.deleteEntry(CurrentUser.id(jwt), game, category, slug);
        return ResponseEntity.noContent().build();
    }
}
