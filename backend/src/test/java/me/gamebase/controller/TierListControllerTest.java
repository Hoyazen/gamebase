package me.gamebase.controller;

import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import me.gamebase.dto.TierDto;
import me.gamebase.dto.TierEntryDto;
import me.gamebase.dto.TierListDto;
import me.gamebase.model.Tier;
import me.gamebase.service.EntryService;
import me.gamebase.service.NotFoundException;
import me.gamebase.service.TierListService;

@ExtendWith(MockitoExtension.class)
class TierListControllerTest {

    @Mock
    private TierListService tierListService;
    // branché pour vérifier que "/tier-list" ne lui arrive jamais
    @Mock
    private EntryService entryService;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(
                        new TierListController(tierListService), new EntryController(entryService))
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    @Test
    void getTierList_returns200WithTheTierListAsJson() throws Exception {
        when(tierListService.getTierList("silver-palace")).thenReturn(new TierListDto(
                "Tier list", "Every character ranked.", "CBT2", Instant.parse("2026-11-25T00:00:00Z"),
                List.of(new TierDto(Tier.SSS, "Top of the meta", "The very best.", List.of(
                                new TierEntryDto("characters", "cinderella", "Cinderella", null, (short) 5,
                                        "/cinderella.webp", Map.of("element", "ignis")))),
                        new TierDto(Tier.D, "Niche", null, List.of()))));

        mockMvc.perform(get("/api/games/silver-palace/tier-list"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Tier list"))
                .andExpect(jsonPath("$.intro").value("Every character ranked."))
                .andExpect(jsonPath("$.patch").value("CBT2"))
                // ISO 8601
                .andExpect(jsonPath("$.updatedAt").value("2026-11-25T00:00:00Z"))
                .andExpect(jsonPath("$.tiers[0].tier").value("SSS"))
                .andExpect(jsonPath("$.tiers[0].label").value("Top of the meta"))
                .andExpect(jsonPath("$.tiers[0].description").value("The very best."))
                .andExpect(jsonPath("$.tiers[0].entries[0].category").value("characters"))
                .andExpect(jsonPath("$.tiers[0].entries[0].slug").value("cinderella"))
                .andExpect(jsonPath("$.tiers[0].entries[0].rarity").value(5))
                .andExpect(jsonPath("$.tiers[0].entries[0].attributes.element").value("ignis"))
                // liste vide, pas null
                .andExpect(jsonPath("$.tiers[1].entries.length()").value(0))
                .andExpect(jsonPath("$.id").doesNotExist())
                .andExpect(jsonPath("$.tiers[0].entries[0].id").doesNotExist());
        // "tier-list" n'a pas été pris pour une catégorie par la route /{game}/{category}
        verifyNoInteractions(entryService);
    }

    @Test
    void getTierList_returns404WhenTheGameHasNoTierList() throws Exception {
        when(tierListService.getTierList("genshin-impact"))
                .thenThrow(new NotFoundException("Game 'genshin-impact' has no tier list"));

        mockMvc.perform(get("/api/games/genshin-impact/tier-list"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("Game 'genshin-impact' has no tier list"));
    }

    @Test
    void getTierList_returns400WhenGameSlugHasAnInvalidFormat() throws Exception {
        mockMvc.perform(get("/api/games/Silver_Palace/tier-list"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value(
                        "game: must contain only lowercase letters, digits and hyphens"));
        verifyNoInteractions(tierListService);
    }
}
