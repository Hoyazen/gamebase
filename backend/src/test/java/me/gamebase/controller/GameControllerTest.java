package me.gamebase.controller;

import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import me.gamebase.dto.CategoryDto;
import me.gamebase.dto.CategoryFilterDto;
import me.gamebase.dto.EntryDetailDto;
import me.gamebase.dto.GameDetailDto;
import me.gamebase.dto.GameDto;
import me.gamebase.service.GameService;
import me.gamebase.service.NotFoundException;

// Test du controller : on simule des requêtes HTTP avec MockMvc, sans démarrer de serveur.
// Le service est mocké : on vérifie seulement la partie HTTP (route, code, JSON).
@ExtendWith(MockitoExtension.class)
class GameControllerTest {

    @Mock
    private GameService gameService;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        // standaloneSetup : MockMvc avec seulement ce controller et notre gestionnaire d'erreurs
        mockMvc = MockMvcBuilders.standaloneSetup(new GameController(gameService))
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    // ----- GET /api/games -----

    @Test
    void getAllGames_returns200WithTheGamesAsJson() throws Exception {
        when(gameService.getAllGames()).thenReturn(List.of(
                new GameDto("silver-palace", "Silver Palace", "/logo.webp", "/banner.jpg", "Characters · Guides", false),
                new GameDto("genshin-impact", "Genshin Impact", "/logo-g.svg", "/banner-g.jpg", null, true)));

        // jsonPath lit le JSON de la réponse : "$[0].slug" = le slug du premier élément de la liste
        mockMvc.perform(get("/api/games"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].slug").value("silver-palace"))
                .andExpect(jsonPath("$[0].name").value("Silver Palace"))
                .andExpect(jsonPath("$[0].tagline").value("Characters · Guides"))
                .andExpect(jsonPath("$[0].comingSoon").value(false))
                .andExpect(jsonPath("$[1].comingSoon").value(true))
                // L'id technique ne doit pas être envoyé
                .andExpect(jsonPath("$[0].id").doesNotExist());
    }

    // ----- GET /api/games/{game} -----

    @Test
    void getGame_returns200WithTheGameAndItsCategories() throws Exception {
        when(gameService.getGame("silver-palace")).thenReturn(new GameDetailDto(
                "silver-palace", "Silver Palace", "Guides for Silver Palace.", "/logo.webp", "/banner.jpg",
                "Beta data.",
                List.of(new CategoryDto("characters", "Characters", "Profiles, skills & builds", "/c.webp",
                                "Every character.", "character", "portrait", true,
                                List.of(new CategoryFilterDto("element", "Element", "elements"))),
                        new CategoryDto("catalysts", "Catalysts", null, null, null, null, "tile", false, List.of())),
                new EntryDetailDto("silver-palace", "characters", "cinderella", "Cinderella", (short) 5,
                        "/cinderella.webp", Map.of("element", "ignis"), null),
                true));

        mockMvc.perform(get("/api/games/silver-palace"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Silver Palace"))
                .andExpect(jsonPath("$.description").value("Guides for Silver Palace."))
                .andExpect(jsonPath("$.logo").value("/logo.webp"))
                .andExpect(jsonPath("$.banner").value("/banner.jpg"))
                .andExpect(jsonPath("$.notice").value("Beta data."))
                .andExpect(jsonPath("$.categories.length()").value(2))
                .andExpect(jsonPath("$.categories[0].slug").value("characters"))
                .andExpect(jsonPath("$.categories[0].description").value("Profiles, skills & builds"))
                .andExpect(jsonPath("$.categories[0].image").value("/c.webp"))
                .andExpect(jsonPath("$.categories[0].intro").value("Every character."))
                .andExpect(jsonPath("$.categories[0].itemName").value("character"))
                .andExpect(jsonPath("$.categories[0].cardStyle").value("portrait"))
                .andExpect(jsonPath("$.categories[0].hasDetails").value(true))
                .andExpect(jsonPath("$.categories[0].filters[0].attribute").value("element"))
                .andExpect(jsonPath("$.categories[0].filters[0].label").value("Element"))
                .andExpect(jsonPath("$.categories[0].filters[0].iconFolder").value("elements"))
                // Une catégorie sans filtre renvoie une liste vide, pas null
                .andExpect(jsonPath("$.categories[1].filters.length()").value(0))
                .andExpect(jsonPath("$.categories[1].name").value("Catalysts"))
                .andExpect(jsonPath("$.categories[1].cardStyle").value("tile"))
                .andExpect(jsonPath("$.categories[1].hasDetails").value(false))
                // La position sert au tri côté serveur, elle n'est pas envoyée
                .andExpect(jsonPath("$.categories[0].position").doesNotExist())
                .andExpect(jsonPath("$.latestCharacter.slug").value("cinderella"))
                .andExpect(jsonPath("$.latestCharacter.data.element").value("ignis"))
                .andExpect(jsonPath("$.hasTierList").value(true));
    }

    @Test
    void getGame_returns404WhenGameDoesNotExist() throws Exception {
        when(gameService.getGame("unknown")).thenThrow(new NotFoundException("Game 'unknown' not found"));

        mockMvc.perform(get("/api/games/unknown"))
                .andExpect(status().isNotFound())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.detail").value("Game 'unknown' not found"));
    }

    @Test
    void getGame_returns400WhenSlugHasAnInvalidFormat() throws Exception {
        mockMvc.perform(get("/api/games/Silver_Palace"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value(
                        "game: must contain only lowercase letters, digits and hyphens"));
        // La valeur est refusée avant d'arriver au service
        verifyNoInteractions(gameService);
    }
}
