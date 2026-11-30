package me.gamebase;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.support.TransactionTemplate;

import jakarta.servlet.http.Cookie;
import me.gamebase.dto.ConsistencyReportDto;
import me.gamebase.dto.EntryCreateRequest;
import me.gamebase.dto.EntryKeyDto;
import me.gamebase.dto.EntryUpdateRequest;
import me.gamebase.model.AuditAction;
import me.gamebase.model.AuditEvent;
import me.gamebase.model.Category;
import me.gamebase.model.Entry;
import me.gamebase.model.EntryDetail;
import me.gamebase.model.Game;
import me.gamebase.repository.AuditEventRepository;
import me.gamebase.repository.CategoryRepository;
import me.gamebase.repository.EntryDetailRepository;
import me.gamebase.repository.EntryRepository;
import me.gamebase.repository.GameRepository;
import me.gamebase.service.AdminEntryService;
import me.gamebase.service.AuditService;
import tools.jackson.databind.json.JsonMapper;

// Tests de l'admin des fiches de bout en bout : vrais filtres de sécurité, vraies bases Docker.
// Chaque test crée son propre jeu (slug aléatoire), une catégorie et une fiche "alpha" avec son détail
// MongoDB, un compte ADMIN et un compte USER, puis supprime tout (y compris les événements d'audit du jeu).
//
// @MockitoSpyBean : le vrai dépôt MongoDB, qu'un test peut faire échouer à la demande (MongoDB « en panne »).
// Hors de ces tests, il se comporte normalement.
@SpringBootTest
@AutoConfigureMockMvc
class AdminEntryIntegrationTest {

    private static final String DOMAIN = "@admin-test.example";
    private static final String PASSWORD = "correct horse battery";

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private GameRepository gameRepository;
    @Autowired
    private CategoryRepository categoryRepository;
    @Autowired
    private EntryRepository entryRepository;
    @MockitoSpyBean
    private EntryDetailRepository entryDetailRepository;
    @Autowired
    private AuditEventRepository auditEventRepository;
    @Autowired
    private AdminEntryService adminEntryService;
    @Autowired
    private AuditService auditService;
    @Autowired
    private TransactionTemplate transactionTemplate;
    @Autowired
    private MongoTemplate mongoTemplate;
    @Autowired
    private JdbcTemplate jdbcTemplate;
    @Autowired
    private JsonMapper jsonMapper;

    private Game game;
    private Category category;
    private Cookie xsrf;
    private Cookie admin;
    private Cookie user;
    private String adminEmail;
    // /api/admin/games/<jeu>/weapons
    private String base;

    @BeforeEach
    void setUp() throws Exception {
        String gameSlug = "admin-test-" + UUID.randomUUID().toString().substring(0, 8);
        game = gameRepository.save(new Game(gameSlug, "Admin Test Game", null, null, null));
        category = categoryRepository.save(new Category(game, "weapons", "Weapons", null, null, 1));
        entryRepository.save(new Entry(category, "alpha", "Alpha", (short) 5, null));
        mongoTemplate.save(new EntryDetail(gameSlug, "weapons", "alpha", Map.of("atk", 48)));
        base = "/api/admin/games/" + gameSlug + "/weapons";

        xsrf = mockMvc.perform(get("/api/auth/csrf")).andReturn().getResponse().getCookie("XSRF-TOKEN");
        adminEmail = register();
        // Comme promote-admin.sql (testé dans SecurityIntegrationTest), avant la connexion
        jdbcTemplate.update("UPDATE users SET role = 'ADMIN' WHERE email = ?", adminEmail);
        admin = login(adminEmail);
        user = login(register());
    }

    @AfterEach
    void cleanUp() {
        // Valeurs passées en paramètres (?), jamais collées dans le SQL
        jdbcTemplate.update("DELETE FROM users WHERE email LIKE ?", "%" + DOMAIN);
        jdbcTemplate.update("DELETE FROM audit_events WHERE game_slug = ?", game.getSlug());
        jdbcTemplate.update("DELETE FROM tier_lists WHERE game_id = ?", game.getId());
        jdbcTemplate.update("DELETE FROM entries WHERE category_id = ?", category.getId());
        categoryRepository.deleteById(category.getId());
        gameRepository.deleteById(game.getId());
        mongoTemplate.remove(Query.query(Criteria.where("game").is(game.getSlug())), EntryDetail.class);
    }

    // ----- Outils -----

    private MockHttpServletRequestBuilder withCsrf(MockHttpServletRequestBuilder request) {
        return request.cookie(xsrf).header("X-XSRF-TOKEN", xsrf.getValue());
    }

    private MockHttpServletRequestBuilder json(MockHttpServletRequestBuilder request, Object body) {
        return withCsrf(request).contentType(MediaType.APPLICATION_JSON).content(jsonMapper.writeValueAsString(body));
    }

    private String register() throws Exception {
        String suffix = UUID.randomUUID().toString().substring(0, 8);
        String email = "u" + suffix + DOMAIN;
        mockMvc.perform(json(post("/api/auth/register"), Map.of("username", "a" + suffix, "email", email,
                        "password", PASSWORD, "acceptTerms", true)))
                .andExpect(status().isCreated());
        return email;
    }

    private Cookie login(String email) throws Exception {
        String token = mockMvc.perform(json(post("/api/auth/login"), Map.of("email", email, "password", PASSWORD)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getCookie("access_token").getValue();
        return new Cookie("access_token", token);
    }

    private static Map<String, Object> newSword(Map<String, Object> data) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("slug", "sword");
        body.put("name", "Sword");
        body.put("rarity", 4);
        body.put("image", "/images/silver-palace/weapons/sword.webp");
        body.put("data", data);
        return body;
    }

    private static Map<String, Object> alphaUpdate(int version, String name, Map<String, Object> data) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("version", version);
        body.put("name", name);
        body.put("rarity", 5);
        body.put("data", data);
        return body;
    }

    private long countEntries(String slug) {
        return entryRepository.findByCategoryIdAndSlug(category.getId(), slug).stream().count();
    }

    private boolean hasDetail(String slug) {
        return entryDetailRepository.findByGameAndCategoryAndSlug(game.getSlug(), "weapons", slug).isPresent();
    }

    private List<AuditEvent> auditOf(String slug) {
        return auditEventRepository.findByGameSlugAndCategorySlugAndEntrySlugOrderByIdAsc(game.getSlug(), "weapons", slug);
    }

    // ----- Accès refusés -----

    @Test
    void routesAdminRefuseesAuxVisiteursEtAuxUtilisateurs() throws Exception {
        Map<String, Object> update = alphaUpdate(0, "Hacked", Map.of());
        List<MockHttpServletRequestBuilder> requests = List.of(
                get(base + "/alpha"),
                json(post(base), newSword(Map.of())),
                json(put(base + "/alpha"), update),
                withCsrf(delete(base + "/alpha")));

        for (MockHttpServletRequestBuilder request : requests) {
            // Visiteur : 401 ; USER : 403 (même avec le bon token CSRF)
            mockMvc.perform(request).andExpect(status().isUnauthorized());
            mockMvc.perform(request.cookie(user)).andExpect(status().isForbidden());
        }
        assertThat(countEntries("sword")).isZero();
        assertThat(entryRepository.findByCategoryIdAndSlug(category.getId(), "alpha").orElseThrow().getName())
                .isEqualTo("Alpha");
        assertThat(auditOf("alpha")).isEmpty();
    }

    @Test
    void ecrituresAdminSansTokenCsrfRepondent403() throws Exception {
        String body = jsonMapper.writeValueAsString(newSword(Map.of()));
        mockMvc.perform(post(base).cookie(admin).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.detail").value("Missing or invalid CSRF token."));
        mockMvc.perform(put(base + "/alpha").cookie(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(jsonMapper.writeValueAsString(alphaUpdate(0, "X", Map.of()))))
                .andExpect(status().isForbidden());
        mockMvc.perform(delete(base + "/alpha").cookie(admin)).andExpect(status().isForbidden());
        assertThat(countEntries("sword")).isZero();
        assertThat(countEntries("alpha")).isOne();
    }

    // ----- Parcours complet -----

    @Test
    void creerModifierPuisSupprimer() throws Exception {
        // Création : 201, la fiche et son détail dans les deux bases, publiques tout de suite
        mockMvc.perform(json(post(base), newSword(Map.of("atk", 30))).cookie(admin))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.slug").value("sword"))
                .andExpect(jsonPath("$.version").value(0))
                .andExpect(jsonPath("$.updatedAt").isNotEmpty());
        mockMvc.perform(get("/api/games/" + game.getSlug() + "/weapons/sword"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.atk").value(30))
                .andExpect(jsonPath("$.updatedAt").isNotEmpty());

        // Modification avec la bonne version : 200, version 1
        mockMvc.perform(json(put(base + "/sword"),
                        Map.of("version", 0, "name", "Great Sword", "rarity", 4,
                                "image", "/images/silver-palace/weapons/sword.webp", "data", Map.of("atk", 35)))
                        .cookie(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Great Sword"))
                .andExpect(jsonPath("$.version").value(1));
        mockMvc.perform(get(base + "/sword").cookie(admin))
                .andExpect(jsonPath("$.data.atk").value(35))
                .andExpect(jsonPath("$.version").value(1));

        // Un deuxième formulaire ouvert sur la version 0 : 409, rien n'est écrasé
        mockMvc.perform(json(put(base + "/sword"),
                        Map.of("version", 0, "name", "Old form", "data", Map.of("atk", 1))).cookie(admin))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("This entry was changed by someone else. Reload it."));
        mockMvc.perform(get(base + "/sword").cookie(admin)).andExpect(jsonPath("$.name").value("Great Sword"));

        // Suppression : 204, plus rien dans les deux bases, la fiche publique répond 404
        mockMvc.perform(withCsrf(delete(base + "/sword")).cookie(admin)).andExpect(status().isNoContent());
        mockMvc.perform(get("/api/games/" + game.getSlug() + "/weapons/sword")).andExpect(status().isNotFound());
        assertThat(countEntries("sword")).isZero();
        assertThat(hasDetail("sword")).isFalse();

        // Le journal garde les trois actions, avec le pseudo de l'admin et les champs modifiés
        List<AuditEvent> events = auditOf("sword");
        assertThat(events).extracting(AuditEvent::getAction)
                .containsExactly(AuditAction.CREATE, AuditAction.UPDATE, AuditAction.DELETE);
        assertThat(events.get(1).getChangedFields()).isEqualTo("name, data");
        assertThat(events).allSatisfy(event -> {
            assertThat(event.getUsername()).startsWith("a");
            assertThat(event.getUserId()).isNotNull();
            // L'id de la fiche reste dans le journal après sa suppression
            assertThat(event.getEntryId()).isEqualTo(events.get(0).getEntryId());
        });
    }

    // ----- Journal (GET /api/admin/audit, 4d) -----

    @Test
    void journalRefuseAuxVisiteursEtAuxUtilisateurs() throws Exception {
        mockMvc.perform(get("/api/admin/audit")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/admin/audit").cookie(user)).andExpect(status().isForbidden());
    }

    @Test
    void journalDonneLesDerniersEvenements_duPlusRecentAuPlusAncien() throws Exception {
        mockMvc.perform(json(post(base), newSword(Map.of())).cookie(admin)).andExpect(status().isCreated());
        mockMvc.perform(json(put(base + "/sword"),
                        Map.of("version", 0, "name", "Great Sword", "rarity", 4,
                                "image", "/images/silver-palace/weapons/sword.webp", "data", Map.of()))
                        .cookie(admin))
                .andExpect(status().isOk());

        // Les deux événements de ce test sont les plus récents de la table : en tête de la liste
        mockMvc.perform(get("/api/admin/audit").cookie(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].action").value("UPDATE"))
                .andExpect(jsonPath("$[0].game").value(game.getSlug()))
                .andExpect(jsonPath("$[0].category").value("weapons"))
                .andExpect(jsonPath("$[0].slug").value("sword"))
                .andExpect(jsonPath("$[0].changedFields").value("name"))
                .andExpect(jsonPath("$[0].username").isNotEmpty())
                .andExpect(jsonPath("$[0].createdAt").isNotEmpty())
                // Minimisation : ni l'id du compte, ni l'id de la fiche
                .andExpect(jsonPath("$[0].userId").doesNotExist())
                .andExpect(jsonPath("$[0].entryId").doesNotExist())
                .andExpect(jsonPath("$[1].action").value("CREATE"))
                .andExpect(jsonPath("$[1].slug").value("sword"))
                .andExpect(jsonPath("$.length()").value(org.hamcrest.Matchers.lessThanOrEqualTo(50)));
    }

    @Test
    void slugDejaPrisRepond409() throws Exception {
        Map<String, Object> body = newSword(Map.of());
        body.put("slug", "alpha");

        mockMvc.perform(json(post(base), body).cookie(admin))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("An entry with this slug already exists in this category."));
        assertThat(auditOf("alpha")).isEmpty();
    }

    @Test
    void jeuOuCategorieInconnusRepondent404() throws Exception {
        mockMvc.perform(json(post("/api/admin/games/" + game.getSlug() + "/nope"), newSword(Map.of())).cookie(admin))
                .andExpect(status().isNotFound());
        mockMvc.perform(get(base + "/nope").cookie(admin)).andExpect(status().isNotFound());
    }

    @Test
    void donneesInvalidesRepondent400AvecLeChamp() throws Exception {
        Map<String, Object> body = newSword(Map.of("$where", "sleep(1000)"));
        body.put("name", " ");
        body.put("image", "https://evil.example/sword.webp");

        mockMvc.perform(json(post(base), body).cookie(admin))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.data").value("keys must contain only letters, digits, '_' and '-' (max 64)"))
                .andExpect(jsonPath("$.errors.image").value("must be a path like /images/<game>/<folder>/<name>.webp"))
                .andExpect(jsonPath("$.errors.name").exists());
        assertThat(countEntries("sword")).isZero();
        assertThat(hasDetail("sword")).isFalse();
    }

    // Mass assignment : le jeu, la catégorie et le slug viennent de l'adresse, jamais du corps
    @Test
    void leCorpsNePeutPasDeplacerNiRenommerLaFiche() throws Exception {
        Map<String, Object> body = alphaUpdate(0, "Alpha 2", Map.of("atk", 48));
        body.put("game", "silver-palace");
        body.put("category", "characters");
        body.put("slug", "hacked");
        body.put("updatedAt", "2000-01-01T00:00:00Z");

        mockMvc.perform(json(put(base + "/alpha"), body).cookie(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.game").value(game.getSlug()))
                .andExpect(jsonPath("$.category").value("weapons"))
                .andExpect(jsonPath("$.slug").value("alpha"));
        Entry alpha = entryRepository.findByCategoryIdAndSlug(category.getId(), "alpha").orElseThrow();
        assertThat(alpha.getName()).isEqualTo("Alpha 2");
        assertThat(alpha.getUpdatedAt()).isAfter(java.time.Instant.parse("2026-01-01T00:00:00Z"));
        assertThat(countEntries("hacked")).isZero();
    }

    // ----- Cohérence entre PostgreSQL et MongoDB -----

    @Test
    void mongoEnPanneRienNEstCreeDansPostgres() throws Exception {
        doThrow(new IllegalStateException("MongoDB down")).when(entryDetailRepository).save(any());

        // 500 avec un message général : le détail ("MongoDB down") reste dans les logs
        mockMvc.perform(json(post(base), newSword(Map.of("atk", 30))).cookie(admin))
                .andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.detail").value("An unexpected error occurred."));

        // L'exception a annulé la transaction PostgreSQL : ni fiche, ni événement d'audit
        assertThat(countEntries("sword")).isZero();
        assertThat(auditOf("sword")).isEmpty();
    }

    @Test
    void mongoEnPanneLaModificationEstAnnulee() throws Exception {
        doThrow(new IllegalStateException("MongoDB down")).when(entryDetailRepository).save(any());

        mockMvc.perform(json(put(base + "/alpha"), alphaUpdate(0, "Alpha 2", Map.of("atk", 99))).cookie(admin))
                .andExpect(status().isInternalServerError());

        Entry alpha = entryRepository.findByCategoryIdAndSlug(category.getId(), "alpha").orElseThrow();
        assertThat(alpha.getName()).isEqualTo("Alpha");
        assertThat(alpha.getVersion()).isZero();
        assertThat(alpha.getUpdatedAt()).isNull();
        assertThat(auditOf("alpha")).isEmpty();
    }

    // Le commit PostgreSQL échoue APRÈS l'écriture MongoDB : on le simule en appelant le service dans
    // une transaction qu'on annule ensuite (setRollbackOnly). La compensation doit défaire MongoDB.
    @Test
    void creationAnnuleeApresMongoLeDocumentEstSupprime() {
        long adminId = jdbcTemplate.queryForObject("SELECT id FROM users WHERE email = ?", Long.class, adminEmail);

        transactionTemplate.executeWithoutResult(status -> {
            adminEntryService.createEntry(adminId, game.getSlug(), "weapons",
                    new EntryCreateRequest("sword", "Sword", null, (short) 4, null, null, Map.of("atk", 30)));
            // MongoDB a déjà écrit, PostgreSQL pas encore validé
            assertThat(hasDetail("sword")).isTrue();
            status.setRollbackOnly();
        });

        assertThat(countEntries("sword")).isZero();
        assertThat(hasDetail("sword")).isFalse();
        assertThat(auditOf("sword")).isEmpty();
    }

    @Test
    void modificationAnnuleeApresMongoLAncienContenuEstRemis() {
        long adminId = jdbcTemplate.queryForObject("SELECT id FROM users WHERE email = ?", Long.class, adminEmail);

        transactionTemplate.executeWithoutResult(status -> {
            adminEntryService.updateEntry(adminId, game.getSlug(), "weapons", "alpha",
                    new EntryUpdateRequest(0, "Alpha 2", null, (short) 5, null, null, Map.of("atk", 99)));
            status.setRollbackOnly();
        });

        assertThat(entryDetailRepository.findByGameAndCategoryAndSlug(game.getSlug(), "weapons", "alpha"))
                .hasValueSatisfying(detail -> assertThat(detail.getData()).isEqualTo(Map.of("atk", 48)));
        assertThat(entryRepository.findByCategoryIdAndSlug(category.getId(), "alpha").orElseThrow().getName())
                .isEqualTo("Alpha");
    }

    @Test
    void suppressionAnnuleeLeDetailMongoReste() {
        long adminId = jdbcTemplate.queryForObject("SELECT id FROM users WHERE email = ?", Long.class, adminEmail);

        transactionTemplate.executeWithoutResult(status -> {
            adminEntryService.deleteEntry(adminId, game.getSlug(), "weapons", "alpha");
            status.setRollbackOnly();
        });

        // PostgreSQL a annulé : la fiche existe toujours, et son détail n'a jamais été supprimé
        assertThat(countEntries("alpha")).isOne();
        assertThat(hasDetail("alpha")).isTrue();
    }

    // ----- Suppression et journal -----

    @Test
    void suppressionRetireLaFicheDesFavorisEtDesTierLists() throws Exception {
        long entryId = entryRepository.findByCategoryIdAndSlug(category.getId(), "alpha").orElseThrow().getId();
        long userId = jdbcTemplate.queryForObject("SELECT id FROM users WHERE email = ?", Long.class, adminEmail);
        jdbcTemplate.update("INSERT INTO favorites (user_id, entry_id) VALUES (?, ?)", userId, entryId);
        Long tierListId = jdbcTemplate.queryForObject(
                "INSERT INTO tier_lists (game_id, title) VALUES (?, 'Test') RETURNING id", Long.class, game.getId());
        jdbcTemplate.update("INSERT INTO tier_list_items (tier_list_id, entry_id, tier, position) VALUES (?, ?, 'S', 0)",
                tierListId, entryId);

        mockMvc.perform(withCsrf(delete(base + "/alpha")).cookie(admin)).andExpect(status().isNoContent());

        assertThat(jdbcTemplate.queryForObject("SELECT count(*) FROM favorites WHERE entry_id = ?", Long.class, entryId))
                .isZero();
        assertThat(jdbcTemplate.queryForObject("SELECT count(*) FROM tier_list_items WHERE entry_id = ?", Long.class,
                entryId)).isZero();
        assertThat(hasDetail("alpha")).isFalse();
    }

    @Test
    void leJournalResteApresLaSuppressionDuCompteAdmin() throws Exception {
        mockMvc.perform(json(put(base + "/alpha"), alphaUpdate(0, "Alpha 2", Map.of("atk", 48))).cookie(admin))
                .andExpect(status().isOk());
        String username = auditOf("alpha").get(0).getUsername();

        jdbcTemplate.update("DELETE FROM users WHERE email = ?", adminEmail);

        // ON DELETE SET NULL : l'événement reste, sans id, avec le pseudo recopié
        AuditEvent event = auditOf("alpha").get(0);
        assertThat(event.getUserId()).isNull();
        assertThat(event.getUsername()).isEqualTo(username);
    }

    // ----- Purge du journal (4e) -----

    // Le vrai DELETE sur la vraie base, avec l'horloge de l'application. Les dates sont écrites par
    // PostgreSQL (now() - interval) : un événement de 2 ans part, un de 11 mois reste.
    @Test
    void purgeSupprimeLesEvenementsDePlusDUnAn_etGardeLesAutres() {
        String insert = "INSERT INTO audit_events (username, action, game_slug, category_slug, entry_slug, created_at) "
                + "VALUES ('old-admin', 'UPDATE', ?, 'weapons', ?, now() - CAST(? AS interval))";
        jdbcTemplate.update(insert, game.getSlug(), "two-years", "2 years");
        jdbcTemplate.update(insert, game.getSlug(), "eleven-months", "11 months");

        int deleted = auditService.purgeOldEvents();

        // Au moins le nôtre (la base de dev peut en avoir d'autres de plus d'un an, purgés eux aussi)
        assertThat(deleted).isGreaterThanOrEqualTo(1);
        assertThat(auditOf("two-years")).isEmpty();
        assertThat(auditOf("eleven-months")).hasSize(1);
    }

    // ----- Contrôle de cohérence (GET /api/admin/consistency, 4e) -----

    private ConsistencyReportDto consistency() throws Exception {
        String json = mockMvc.perform(get("/api/admin/consistency").cookie(admin))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return jsonMapper.readValue(json, ConsistencyReportDto.class);
    }

    private EntryKeyDto key(String slug) {
        return new EntryKeyDto(game.getSlug(), "weapons", slug);
    }

    @Test
    void coherenceRefuseeAuxVisiteursEtAuxUtilisateurs() throws Exception {
        mockMvc.perform(get("/api/admin/consistency")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/admin/consistency").cookie(user)).andExpect(status().isForbidden());
    }

    @Test
    void coherenceTrouveUnOrphelinCreeALaMain_etUneFicheSansDocument() throws Exception {
        // Orphelin créé à la main dans MongoDB (aucune ligne "ghost" dans PostgreSQL)
        mongoTemplate.save(new EntryDetail(game.getSlug(), "weapons", "ghost", Map.of("atk", 1)));
        // Fiche PostgreSQL sans document
        entryRepository.save(new Entry(category, "beta", "Beta", (short) 3, null));

        ConsistencyReportDto report = consistency();

        assertThat(report.orphanDocuments()).contains(key("ghost")).doesNotContain(key("alpha"));
        assertThat(report.entriesWithoutDocument()).contains(key("beta")).doesNotContain(key("alpha"));
        assertThat(report.entriesChecked()).isGreaterThanOrEqualTo(2);
        assertThat(report.documentsChecked()).isGreaterThanOrEqualTo(2);

        // Une des deux corrections de docs/admin.md : recréer la fiche avec le même slug.
        // Le document orphelin est réutilisé (upsert) et reçoit le nouveau data : il n'est plus orphelin.
        Map<String, Object> ghost = newSword(Map.of("atk", 2));
        ghost.put("slug", "ghost");
        mockMvc.perform(json(post(base), ghost).cookie(admin)).andExpect(status().isCreated());
        assertThat(consistency().orphanDocuments()).doesNotContain(key("ghost"));
        assertThat(entryDetailRepository.findByGameAndCategoryAndSlug(game.getSlug(), "weapons", "ghost"))
                .hasValueSatisfying(detail -> assertThat(detail.getData()).isEqualTo(Map.of("atk", 2)));
    }

    // Le cas prévu par le plan : la fiche est supprimée (commit PostgreSQL), mais la suppression
    // MongoDB, faite après le commit, échoue. Le document orphelin est retrouvé par le contrôle.
    @Test
    void suppressionMongoRateeApresLeCommit_lOrphelinEstDetecte() throws Exception {
        doThrow(new IllegalStateException("MongoDB down"))
                .when(entryDetailRepository).deleteByGameAndCategoryAndSlug(any(), any(), any());

        mockMvc.perform(withCsrf(delete(base + "/alpha")).cookie(admin)).andExpect(status().isNoContent());

        assertThat(countEntries("alpha")).isZero();
        assertThat(consistency().orphanDocuments()).contains(key("alpha"));
    }

    @Test
    void laBaseRefuseUneActionInconnueDansLeJournal() {
        assertThatThrownBy(() -> jdbcTemplate.update(
                "INSERT INTO audit_events (username, action, game_slug, category_slug, entry_slug) VALUES ('x', 'HACK', ?, 'weapons', 'alpha')",
                game.getSlug()))
                .isInstanceOf(DataIntegrityViolationException.class)
                .hasMessageContaining("chk_audit_events_action");
    }
}
