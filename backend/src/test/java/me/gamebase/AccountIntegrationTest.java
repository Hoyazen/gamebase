package me.gamebase;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.allOf;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.startsWith;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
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

// Changement de mot de passe et suppression du compte, de bout en bout :
// vrais filtres de sécurité, vraies bases Docker. Les comptes créés sont supprimés après chaque test.
@SpringBootTest
@AutoConfigureMockMvc
class AccountIntegrationTest {

    private static final String DOMAIN = "@account-test.example";
    private static final String PASSWORD = "correct horse battery";
    private static final String NEW_PASSWORD = "a brand new passphrase";
    private static final AtomicInteger NEXT_IP = new AtomicInteger(1);

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private JdbcTemplate jdbcTemplate;
    @Autowired
    private GameRepository gameRepository;
    @Autowired
    private CategoryRepository categoryRepository;
    @Autowired
    private EntryRepository entryRepository;

    // Une adresse IP par test : les compteurs d'échecs (par IP) d'un test ne gênent pas les autres
    private final String ip = "10.98.0." + NEXT_IP.getAndIncrement();
    private Cookie xsrf;
    private String email;

    @BeforeEach
    void setUp() throws Exception {
        xsrf = mockMvc.perform(get("/api/auth/csrf")).andReturn().getResponse().getCookie("XSRF-TOKEN");
    }

    @AfterEach
    void cleanUp() {
        // Valeur passée en paramètre (?), jamais collée dans le SQL
        jdbcTemplate.update("DELETE FROM users WHERE email LIKE ?", "%" + DOMAIN);
    }

    // ----- Outils -----

    // Requête avec le token CSRF et l'adresse IP du test
    private MockHttpServletRequestBuilder send(MockHttpServletRequestBuilder request, String json) {
        return request.cookie(xsrf).header("X-XSRF-TOKEN", xsrf.getValue())
                .with(r -> {
                    r.setRemoteAddr(ip);
                    return r;
                })
                .contentType(MediaType.APPLICATION_JSON).content(json);
    }

    // Crée un compte, se connecte et renvoie le cookie du token
    private Cookie newUser() throws Exception {
        String suffix = UUID.randomUUID().toString().substring(0, 8);
        email = "u" + suffix + DOMAIN;
        mockMvc.perform(send(post("/api/auth/register"), """
                {"username":"a%s","email":"%s","password":"%s","acceptTerms":true}"""
                .formatted(suffix, email, PASSWORD)))
                .andExpect(status().isCreated());
        return login(PASSWORD);
    }

    private Cookie login(String password) throws Exception {
        String token = mockMvc.perform(send(post("/api/auth/login"), """
                {"email":"%s","password":"%s"}""".formatted(email, password)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getCookie("access_token").getValue();
        return new Cookie("access_token", token);
    }

    private static String changeJson(String current, String next) {
        return """
                {"currentPassword":"%s","newPassword":"%s"}""".formatted(current, next);
    }

    private static String deleteJson(String password) {
        return """
                {"password":"%s"}""".formatted(password);
    }

    // ----- Accès refusés -----

    @Test
    void sansConnexionLesDeuxRoutesRepondent401() throws Exception {
        mockMvc.perform(send(put("/api/me/password"), changeJson(PASSWORD, NEW_PASSWORD)))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(send(delete("/api/me"), deleteJson(PASSWORD)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void sansTokenCsrfLesDeuxRoutesRepondent403() throws Exception {
        Cookie user = newUser();
        mockMvc.perform(put("/api/me/password").cookie(user)
                        .contentType(MediaType.APPLICATION_JSON).content(changeJson(PASSWORD, NEW_PASSWORD)))
                .andExpect(status().isForbidden());
        mockMvc.perform(delete("/api/me").cookie(user)
                        .contentType(MediaType.APPLICATION_JSON).content(deleteJson(PASSWORD)))
                .andExpect(status().isForbidden());
        // Le compte existe toujours, avec l'ancien mot de passe
        login(PASSWORD);
    }

    // ----- Changement de mot de passe -----

    @Test
    void changementDeMotDePasseDeconnecteLesAnciensTokensEtGardeCetAppareilConnecte() throws Exception {
        Cookie user = newUser();
        // Un deuxième appareil connecté au même compte
        Cookie otherDevice = login(PASSWORD);

        String newToken = mockMvc.perform(send(put("/api/me/password"), changeJson(PASSWORD, NEW_PASSWORD))
                        .cookie(user))
                .andExpect(status().isNoContent())
                .andExpect(header().stringValues(HttpHeaders.SET_COOKIE,
                        hasItem(allOf(startsWith("access_token="), containsString("HttpOnly")))))
                .andReturn().getResponse().getCookie("access_token").getValue();

        // Les anciens tokens (cet appareil avant le changement, l'autre appareil) sont refusés
        mockMvc.perform(get("/api/me").cookie(user)).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/me").cookie(otherDevice)).andExpect(status().isUnauthorized());
        // Le nouveau cookie fonctionne
        mockMvc.perform(get("/api/me").cookie(new Cookie("access_token", newToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(email));

        // L'ancien mot de passe ne marche plus, le nouveau oui
        mockMvc.perform(send(post("/api/auth/login"), """
                {"email":"%s","password":"%s"}""".formatted(email, PASSWORD)))
                .andExpect(status().isUnauthorized());
        login(NEW_PASSWORD);
    }

    @Test
    void mauvaisMotDePasseActuelRepond400SousLeChampEtNeChangeRien() throws Exception {
        Cookie user = newUser();

        mockMvc.perform(send(put("/api/me/password"), changeJson("not my password", NEW_PASSWORD)).cookie(user))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.currentPassword").value("incorrect password"))
                // Jamais le mot de passe dans la réponse
                .andExpect(result -> assertThat(result.getResponse().getContentAsString())
                        .doesNotContain("not my password"));

        // Le token et le mot de passe n'ont pas changé
        mockMvc.perform(get("/api/me").cookie(user)).andExpect(status().isOk());
        login(PASSWORD);
    }

    @Test
    void nouveauMotDePasseTropCourtRepond400() throws Exception {
        Cookie user = newUser();
        mockMvc.perform(send(put("/api/me/password"), changeJson(PASSWORD, "short")).cookie(user))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.newPassword").value("must be at least 12 characters"));
    }

    @Test
    void leMotDePasseActuelCompteDansLaLimiteDesTentatives() throws Exception {
        Cookie user = newUser();
        // 5 erreurs (MAX_FAILURES_PER_EMAIL), puis le bon mot de passe est refusé lui aussi
        for (int i = 0; i < 5; i++) {
            mockMvc.perform(send(put("/api/me/password"), changeJson("wrong password " + i, NEW_PASSWORD)).cookie(user))
                    .andExpect(status().isBadRequest());
        }
        mockMvc.perform(send(put("/api/me/password"), changeJson(PASSWORD, NEW_PASSWORD)).cookie(user))
                .andExpect(status().isTooManyRequests());
    }

    // ----- Suppression du compte -----

    @Test
    void suppressionEffaceLeCompteSesFavorisEtLeCookie() throws Exception {
        Cookie user = newUser();
        Long userId = jdbcTemplate.queryForObject("SELECT id FROM users WHERE email = ?", Long.class, email);

        // Une fiche à mettre en favori, dans un jeu créé pour ce test
        String gameSlug = "acc-test-" + UUID.randomUUID().toString().substring(0, 8);
        Game game = gameRepository.save(new Game(gameSlug, "Account Test Game", null, null, null));
        Category category = categoryRepository.save(new Category(game, "weapons", "Weapons", null, null, 1));
        entryRepository.save(new Entry(category, "alpha", "Alpha", (short) 5, null));
        try {
            mockMvc.perform(send(put("/api/me/favorites/" + gameSlug + "/weapons/alpha"), "").cookie(user))
                    .andExpect(status().isNoContent());

            mockMvc.perform(send(delete("/api/me"), deleteJson(PASSWORD)).cookie(user))
                    .andExpect(status().isNoContent())
                    // Le cookie est remplacé par un cookie vide qui expire tout de suite
                    .andExpect(header().stringValues(HttpHeaders.SET_COOKIE,
                            hasItem(allOf(startsWith("access_token=;"), containsString("Max-Age=0")))));

            // La ligne est vraiment supprimée, et ses favoris avec elle (ON DELETE CASCADE)
            Integer users = jdbcTemplate.queryForObject("SELECT count(*) FROM users WHERE id = ?", Integer.class, userId);
            Integer favorites = jdbcTemplate.queryForObject(
                    "SELECT count(*) FROM favorites WHERE user_id = ?", Integer.class, userId);
            assertThat(users).isZero();
            assertThat(favorites).isZero();

            // L'ancien token est refusé, et on ne peut plus se connecter
            mockMvc.perform(get("/api/me").cookie(user)).andExpect(status().isUnauthorized());
            mockMvc.perform(send(post("/api/auth/login"), """
                    {"email":"%s","password":"%s"}""".formatted(email, PASSWORD)))
                    .andExpect(status().isUnauthorized());
        } finally {
            jdbcTemplate.update("DELETE FROM entries WHERE category_id = ?", category.getId());
            categoryRepository.deleteById(category.getId());
            gameRepository.deleteById(game.getId());
        }
    }

    @Test
    void suppressionAvecUnMauvaisMotDePasseRepond400EtGardeLeCompte() throws Exception {
        Cookie user = newUser();

        mockMvc.perform(send(delete("/api/me"), deleteJson("not my password")).cookie(user))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.password").value("incorrect password"));

        mockMvc.perform(get("/api/me").cookie(user)).andExpect(status().isOk());
    }

    @Test
    void suppressionSansMotDePasseRepond400() throws Exception {
        Cookie user = newUser();
        mockMvc.perform(send(delete("/api/me"), "{}").cookie(user))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.password").exists());
        mockMvc.perform(get("/api/me").cookie(user)).andExpect(status().isOk());
    }
}
