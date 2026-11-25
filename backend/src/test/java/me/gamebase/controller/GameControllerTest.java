package me.gamebase.controller;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import me.gamebase.dto.GameDto;
import me.gamebase.service.GameService;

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

    @Test
    void getAllGames_returns200WithTheGamesAsJson() throws Exception {
        when(gameService.getAllGames()).thenReturn(List.of(
                new GameDto("silver-palace", "Silver Palace", "/logo.webp", "/banner.jpg")));

        // jsonPath lit le JSON de la réponse : "$[0].slug" = le slug du premier élément de la liste
        mockMvc.perform(get("/api/games"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].slug").value("silver-palace"))
                .andExpect(jsonPath("$[0].name").value("Silver Palace"))
                // L'id technique ne doit pas être envoyé
                .andExpect(jsonPath("$[0].id").doesNotExist());
    }
}
