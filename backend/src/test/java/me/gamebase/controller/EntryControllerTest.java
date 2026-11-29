package me.gamebase.controller;

import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.util.List;
import java.util.Map;

import org.hamcrest.Matchers;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import me.gamebase.dto.EntryDetailDto;
import me.gamebase.dto.EntrySummaryDto;
import me.gamebase.service.EntryService;
import me.gamebase.service.NotFoundException;

// Test du controller des fiches : routes, codes HTTP (200, 404, 400) et format des erreurs.
@ExtendWith(MockitoExtension.class)
class EntryControllerTest {

    @Mock
    private EntryService entryService;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(new EntryController(entryService))
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    // ----- 200 -----

    @Test
    void getEntries_returns200WithTheEntries() throws Exception {
        when(entryService.getEntries("silver-palace", "weapons")).thenReturn(List.of(
                new EntrySummaryDto("bloodbath", "The Bloodbath Mystery", "Bloodbath", (short) 5, null,
                        Map.of("identity", "saviour"), Instant.parse("2026-11-28T10:00:00Z"))));

        mockMvc.perform(get("/api/games/silver-palace/weapons"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].slug").value("bloodbath"))
                .andExpect(jsonPath("$[0].shortName").value("Bloodbath"))
                .andExpect(jsonPath("$[0].rarity").value(5))
                .andExpect(jsonPath("$[0].attributes.identity").value("saviour"))
                // Date ISO 8601, pour la colonne « Last updated » de la liste admin
                .andExpect(jsonPath("$[0].updatedAt").value("2026-11-28T10:00:00Z"));
    }

    @Test
    void getEntry_returns200WithTheEntryAndItsData() throws Exception {
        when(entryService.getEntry("silver-palace", "weapons", "bloodbath")).thenReturn(
                new EntryDetailDto("silver-palace", "weapons", "bloodbath", "Bloodbath", (short) 5, null,
                        Map.of("stats", Map.of("atk", 48)), null));

        mockMvc.perform(get("/api/games/silver-palace/weapons/bloodbath"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.category").value("weapons"))
                .andExpect(jsonPath("$.name").value("Bloodbath"))
                .andExpect(jsonPath("$.data.stats.atk").value(48));
    }

    // ----- 404 -----

    @Test
    void getEntry_returns404WithAClearMessageWhenNotFound() throws Exception {
        when(entryService.getEntry("silver-palace", "weapons", "unknown"))
                .thenThrow(new NotFoundException("Entry 'unknown' not found in category 'weapons'"));

        mockMvc.perform(get("/api/games/silver-palace/weapons/unknown"))
                .andExpect(status().isNotFound())
                // Format ProblemDetail (RFC 9457)
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.detail").value("Entry 'unknown' not found in category 'weapons'"));
    }

    // ----- 400 -----

    @Test
    void getEntries_returns400WhenGameSlugHasAnInvalidFormat() throws Exception {
        mockMvc.perform(get("/api/games/Bad_Slug/weapons"))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.detail").value(
                        "game: must contain only lowercase letters, digits and hyphens"));
        // La valeur est refusée avant d'arriver au service
        verifyNoInteractions(entryService);
    }

    @Test
    void getEntry_returns400WhenSlugIsTooLong() throws Exception {
        String tooLong = "a".repeat(101);

        mockMvc.perform(get("/api/games/silver-palace/weapons/" + tooLong))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value(Matchers.startsWith("slug: ")));
        verifyNoInteractions(entryService);
    }
}
