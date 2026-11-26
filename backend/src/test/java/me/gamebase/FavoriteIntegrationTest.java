package me.gamebase;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import jakarta.servlet.http.Cookie;
import me.gamebase.model.Category;
import me.gamebase.model.Entry;
import me.gamebase.model.Game;
import me.gamebase.repository.CategoryRepository;
import me.gamebase.repository.EntryRepository;
import me.gamebase.repository.GameRepository;

// Tests des favoris de bout en bout : vrais filtres de sécurité, vraies bases Docker.
// Chaque test crée son propre jeu (slug aléatoire), une catégorie et deux fiches, puis les supprime :
// il ne dépend pas du jeu d'essai et ne laisse rien en base.
@SpringBootTest
@AutoConfigureMockMvc
class FavoriteIntegrationTest {

    private static final String DOMAIN = "@favorite-test.example";
    private static final String PASSWORD = "correct horse battery";

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private GameRepository gameRepository;
    @Autowired
    private CategoryRepository categoryRepository;
    @Autowired
    private EntryRepository entryRepository;
    @Autowired
    private JdbcTemplate jdbcTemplate;

    private Game game;
    private Category category;
    private Cookie xsrf;
    // Adresse de la fiche "alpha" dans l'API des favoris
    private String alphaUrl;

    @BeforeEach
    void setUp() throws Exception {
        String gameSlug = "fav-test-" + UUID.randomUUID().toString().substring(0, 8);
        game = gameRepository.save(new Game(gameSlug, "Favorite Test Game", null, null, null));
        category = categoryRepository.save(new Category(game, "weapons", "Weapons", null, null, 1));
        entryRepository.save(new Entry(category, "alpha", "Alpha", (short) 5, "/images/alpha.webp"));
        entryRepository.save(new Entry(category, "beta", "Beta", (short) 4, null));
        alphaUrl = "/api/me/favorites/" + gameSlug + "/weapons/alpha";

        // Token CSRF, comme le fait le front (voir SecurityIntegrationTest)
        xsrf = mockMvc.perform(get("/api/auth/csrf")).andReturn().getResponse().getCookie("XSRF-TOKEN");
    }

    @AfterEach
    void cleanUp() {
        // Supprimer les comptes supprime leurs favoris (ON DELETE CASCADE), puis fiches, catégorie et jeu.
        // Valeurs passées en paramètres (?), jamais collées dans le SQL.
        jdbcTemplate.update("DELETE FROM users WHERE email LIKE ?", "%" + DOMAIN);
        jdbcTemplate.update("DELETE FROM entries WHERE category_id = ?", category.getId());
        categoryRepository.deleteById(category.getId());
        gameRepository.deleteById(game.getId());
    }

    // ----- Outils -----

    private MockHttpServletRequestBuilder withCsrf(MockHttpServletRequestBuilder request) {
        return request.cookie(xsrf).header("X-XSRF-TOKEN", xsrf.getValue());
    }

    // Crée un compte, se connecte et renvoie le cookie du token
    private Cookie newUser() throws Exception {
        String suffix = UUID.randomUUID().toString().substring(0, 8);
        String email = "u" + suffix + DOMAIN;
        mockMvc.perform(withCsrf(post("/api/auth/register")).contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"username":"f%s","email":"%s","password":"%s","acceptTerms":true}"""
                                .formatted(suffix, email, PASSWORD)))
                .andExpect(status().isCreated());
        String token = mockMvc.perform(withCsrf(post("/api/auth/login")).contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"%s","password":"%s"}""".formatted(email, PASSWORD)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getCookie("access_token").getValue();
        return new Cookie("access_token", token);
    }

    // ----- Accès refusés -----

    @Test
    void lesFavorisDemandentDEtreConnecte() throws Exception {
        mockMvc.perform(get("/api/me/favorites")).andExpect(status().isUnauthorized());
        mockMvc.perform(withCsrf(put(alphaUrl))).andExpect(status().isUnauthorized());
    }

    @Test
    void ajouterOuRetirerSansTokenCsrfRepond403() throws Exception {
        Cookie user = newUser();
        mockMvc.perform(put(alphaUrl).cookie(user))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.detail").value("Missing or invalid CSRF token."));
        mockMvc.perform(delete(alphaUrl).cookie(user)).andExpect(status().isForbidden());
    }

    // ----- Parcours -----

    @Test
    void ajouterPuisListerPuisRetirer() throws Exception {
        Cookie user = newUser();

        mockMvc.perform(get(alphaUrl).cookie(user))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.favorite").value(false));

        // Ajouté deux fois : un seul favori (PUT est idempotent)
        mockMvc.perform(withCsrf(put(alphaUrl)).cookie(user)).andExpect(status().isNoContent());
        mockMvc.perform(withCsrf(put(alphaUrl)).cookie(user)).andExpect(status().isNoContent());

        mockMvc.perform(get(alphaUrl).cookie(user)).andExpect(jsonPath("$.favorite").value(true));
        mockMvc.perform(get("/api/me/favorites").cookie(user))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].game").value(game.getSlug()))
                .andExpect(jsonPath("$[0].gameName").value("Favorite Test Game"))
                .andExpect(jsonPath("$[0].category").value("weapons"))
                .andExpect(jsonPath("$[0].slug").value("alpha"))
                .andExpect(jsonPath("$[0].rarity").value(5))
                .andExpect(jsonPath("$[0].hasDetails").value(true));

        // Retiré deux fois : 204 les deux fois (DELETE est idempotent)
        mockMvc.perform(withCsrf(delete(alphaUrl)).cookie(user)).andExpect(status().isNoContent());
        mockMvc.perform(withCsrf(delete(alphaUrl)).cookie(user)).andExpect(status().isNoContent());
        mockMvc.perform(get("/api/me/favorites").cookie(user)).andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void laListeEstTrieeParRareteDecroissante() throws Exception {
        Cookie user = newUser();
        String betaUrl = alphaUrl.replace("/alpha", "/beta");
        mockMvc.perform(withCsrf(put(betaUrl)).cookie(user)).andExpect(status().isNoContent());
        mockMvc.perform(withCsrf(put(alphaUrl)).cookie(user)).andExpect(status().isNoContent());

        mockMvc.perform(get("/api/me/favorites").cookie(user))
                .andExpect(jsonPath("$[0].slug").value("alpha"))   // 5★
                .andExpect(jsonPath("$[1].slug").value("beta"));   // 4★
    }

    // ----- Chacun ses favoris (IDOR) -----

    @Test
    void unUtilisateurNeVoitNiNeModifieLesFavorisDUnAutre() throws Exception {
        Cookie ashley = newUser();
        Cookie other = newUser();
        mockMvc.perform(withCsrf(put(alphaUrl)).cookie(ashley)).andExpect(status().isNoContent());

        // L'autre compte ne voit pas le favori d'Ashley...
        mockMvc.perform(get("/api/me/favorites").cookie(other)).andExpect(jsonPath("$.length()").value(0));
        mockMvc.perform(get(alphaUrl).cookie(other)).andExpect(jsonPath("$.favorite").value(false));
        // ... et son DELETE ne touche que ses propres favoris
        mockMvc.perform(withCsrf(delete(alphaUrl)).cookie(other)).andExpect(status().isNoContent());
        mockMvc.perform(get(alphaUrl).cookie(ashley)).andExpect(jsonPath("$.favorite").value(true));
    }

    // ----- Erreurs -----

    @Test
    void ficheInconnueRepond404() throws Exception {
        Cookie user = newUser();
        mockMvc.perform(withCsrf(put(alphaUrl.replace("/alpha", "/unknown"))).cookie(user))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("Entry 'unknown' not found in category 'weapons'"));
    }

    @Test
    void slugInvalideRepond400() throws Exception {
        Cookie user = newUser();
        mockMvc.perform(withCsrf(put(alphaUrl.replace("/alpha", "/Bad_Slug"))).cookie(user))
                .andExpect(status().isBadRequest());
    }
}
