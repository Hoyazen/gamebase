package me.gamebase;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.allOf;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.startsWith;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;

import javax.crypto.spec.SecretKeySpec;

import org.hamcrest.Matcher;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultMatcher;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import jakarta.servlet.http.Cookie;
import me.gamebase.model.User;
import me.gamebase.repository.UserRepository;

// Tests de sécurité de bout en bout : l'application démarre en entier, avec les vrais filtres
// de Spring Security et les bases de test (docker compose --profile test up -d). MockMvc simule les requêtes HTTP.
//
// Les comptes créés ont tous un email en "@security-test.example" et sont supprimés après chaque test.
// Chaque test utilise sa propre adresse IP simulée : la limite des tentatives (en mémoire, partagée
// par tous les tests) ne déborde pas d'un test à l'autre.
@SpringBootTest
@AutoConfigureMockMvc
// Capture ce qui est écrit dans la console (donc les logs) : sert aux tests des logs de refus admin
@ExtendWith(OutputCaptureExtension.class)
class SecurityIntegrationTest {

    private static final String DOMAIN = "@security-test.example";
    private static final String PASSWORD = "correct horse battery";
    private static final AtomicInteger NEXT_IP = new AtomicInteger(1);

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private JwtEncoder jwtEncoder;
    @Autowired
    private JdbcTemplate jdbcTemplate;

    // Une adresse IP différente pour chaque test
    private final String ip = "10.99.0." + NEXT_IP.getAndIncrement();

    // Cookie CSRF du test, obtenu comme le fera le front.
    // On n'utilise pas l'outil csrf() de spring-security-test : il remplace le stockage du token
    // (cookie) par un stockage en session pour tous les tests suivants, ce qui ne teste plus
    // le vrai mécanisme.
    private Cookie xsrf;

    @BeforeEach
    void fetchCsrfToken() throws Exception {
        MvcResult result = mockMvc.perform(get("/api/auth/csrf"))
                .andExpect(status().isNoContent())
                .andReturn();
        xsrf = result.getResponse().getCookie("XSRF-TOKEN");
    }

    @AfterEach
    void deleteTestUsers() {
        // Valeur passée en paramètre (?), jamais collée dans le SQL, même dans un test
        jdbcTemplate.update("DELETE FROM users WHERE email LIKE ?", "%" + DOMAIN);
    }

    // ----- Outils -----

    private RequestPostProcessor fromIp() {
        return request -> {
            request.setRemoteAddr(ip);
            return request;
        };
    }

    private static String newEmail() {
        return "u" + UUID.randomUUID().toString().substring(0, 8) + DOMAIN;
    }

    private static String registerJson(String username, String email, String password) {
        return """
                {"username":"%s","email":"%s","password":"%s","acceptTerms":true}"""
                .formatted(username, email, password);
    }

    private static String loginJson(String email, String password) {
        return """
                {"email":"%s","password":"%s"}""".formatted(email, password);
    }

    // POST avec le token CSRF : le cookie XSRF-TOKEN et la même valeur dans l'en-tête X-XSRF-TOKEN
    private MockHttpServletRequestBuilder csrfPost(String url) {
        return post(url).cookie(xsrf).header("X-XSRF-TOKEN", xsrf.getValue());
    }

    // POST JSON avec le token CSRF
    private MockHttpServletRequestBuilder postJson(String url, String body) {
        return csrfPost(url).contentType(MediaType.APPLICATION_JSON).content(body);
    }

    // POST JSON SANS token CSRF, pour vérifier le refus
    private static MockHttpServletRequestBuilder postJsonWithoutCsrf(String url, String body) {
        return post(url).contentType(MediaType.APPLICATION_JSON).content(body);
    }

    // Crée un compte et renvoie son email
    private String register() throws Exception {
        String email = newEmail();
        String username = "t" + UUID.randomUUID().toString().substring(0, 8);
        mockMvc.perform(postJson("/api/auth/register", registerJson(username, email, PASSWORD)))
                .andExpect(status().isCreated());
        return email;
    }

    // Crée un compte, se connecte et renvoie le token du cookie
    private String registerAndLogin() throws Exception {
        String email = register();
        MvcResult result = mockMvc.perform(postJson("/api/auth/login", loginJson(email, PASSWORD))
                        .with(fromIp()))
                .andExpect(status().isOk())
                .andReturn();
        return result.getResponse().getCookie("access_token").getValue();
    }

    private User userOf(String token) {
        // Le "sub" du token est l'id du compte
        String payload = decodePart(token, 1);
        long id = Long.parseLong(payload.replaceAll(".*\"sub\":\"(\\d+)\".*", "$1"));
        return userRepository.findById(id).orElseThrow();
    }

    private static String decodePart(String token, int index) {
        return new String(Base64.getUrlDecoder().decode(token.split("\\.")[index]), StandardCharsets.UTF_8);
    }

    private static String encodePart(String json) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(json.getBytes(StandardCharsets.UTF_8));
    }

    // Une réponse peut contenir plusieurs en-têtes Set-Cookie (token et CSRF) :
    // on cherche celui du token, et on vérifie son contenu
    private static ResultMatcher setsAccessTokenCookie(Matcher<String> content) {
        return header().stringValues(HttpHeaders.SET_COOKIE, hasItem(allOf(startsWith("access_token="), content)));
    }

    private static Cookie tokenCookie(String token) {
        return new Cookie("access_token", token);
    }

    private static JwtClaimsSet claims(User user, Instant issuedAt, Instant expiresAt) {
        return JwtClaimsSet.builder()
                .subject(user.getId().toString())
                .claim("role", "USER")
                .claim("ver", user.getTokenVersion())
                .issuedAt(issuedAt)
                .expiresAt(expiresAt)
                .build();
    }

    // ----- Accès sans connexion -----

    @Test
    void meSansCookieRepond401() throws Exception {
        mockMvc.perform(get("/api/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.detail").value("Authentication required."));
    }

    @Test
    void lesPagesDuSiteRestentPubliques() throws Exception {
        mockMvc.perform(get("/api/games")).andExpect(status().isOk());
    }

    @Test
    void unCookieExpireNeCassePasLesPagesPubliques() throws Exception {
        String token = registerAndLogin();
        Instant past = Instant.now().minus(8, ChronoUnit.DAYS);
        String expired = jwtEncoder.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(),
                claims(userOf(token), past, past.plus(7, ChronoUnit.DAYS)))).getTokenValue();

        mockMvc.perform(get("/api/games").cookie(tokenCookie(expired))).andExpect(status().isOk());
    }

    // ----- CSRF -----

    @Test
    void connexionSansTokenCsrfRepond403() throws Exception {
        String email = register();
        mockMvc.perform(postJsonWithoutCsrf("/api/auth/login", loginJson(email, PASSWORD)).with(fromIp()))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.detail").value("Missing or invalid CSRF token."));
    }

    @Test
    void connexionAvecUnTokenCsrfFauxRepond403() throws Exception {
        String email = register();
        // Un autre site pourrait deviner le nom de l'en-tête, pas la valeur du cookie
        mockMvc.perform(postJsonWithoutCsrf("/api/auth/login", loginJson(email, PASSWORD))
                        .cookie(xsrf).header("X-XSRF-TOKEN", "guessed-value").with(fromIp()))
                .andExpect(status().isForbidden());
    }

    @Test
    void csrfResteActifQuandLaRequeteContientUnToken() throws Exception {
        // Par défaut, le support JWT de Spring Security désactive le CSRF quand il trouve un token.
        // Ici le token est dans un cookie : le CSRF doit rester obligatoire (voir SecurityConfig).
        String token = registerAndLogin();

        // POST connecté sans CSRF : refusé par le filtre CSRF
        mockMvc.perform(post("/api/me").cookie(tokenCookie(token)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.detail").value("Missing or invalid CSRF token."));
        // Avec CSRF : la sécurité laisse passer, et Spring répond 405 (pas de POST sur /api/me)
        mockMvc.perform(csrfPost("/api/me").cookie(tokenCookie(token)))
                .andExpect(status().isMethodNotAllowed());
    }

    @Test
    void leCookieCsrfEstLisibleParLeFrontEtLimiteAuSite() throws Exception {
        // Pas HttpOnly : le front doit le lire pour le recopier dans l'en-tête.
        // SameSite=Strict : jamais envoyé par une requête venant d'un autre site.
        assertThat(xsrf.isHttpOnly()).isFalse();
        assertThat(xsrf.getAttribute("SameSite")).isEqualTo("Strict");
        assertThat(xsrf.getValue()).isNotBlank();
    }

    // ----- Inscription -----

    @Test
    void inscriptionAvecUnEmailDejaUtiliseRepondCommeUneInscriptionReussie() throws Exception {
        String email = register();

        // Mêmes code et message qu'une vraie inscription, même avec des majuscules
        mockMvc.perform(postJson("/api/auth/register",
                        registerJson("other" + UUID.randomUUID().toString().substring(0, 6),
                                email.toUpperCase(), PASSWORD)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.message").value(containsString("You can now log in")))
                // Pas de connexion automatique : aucun cookie de token
                .andExpect(header().stringValues(HttpHeaders.SET_COOKIE, not(hasItem(startsWith("access_token=")))));
    }

    @Test
    void inscriptionAvecUnMotDePasseTropCourtRepond400AvecLeChamp() throws Exception {
        mockMvc.perform(postJson("/api/auth/register", registerJson("shorty", newEmail(), "elevenchars"))
                        )
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.password").value("must be at least 12 characters"))
                // La valeur envoyée n'est jamais recopiée dans la réponse
                .andExpect(content().string(not(containsString("elevenchars"))));
    }

    @Test
    void inscriptionAvecUnMotDePasseDePlusDe72OctetsRepond400() throws Exception {
        // 37 "é" : 37 caractères mais 74 octets
        mockMvc.perform(postJson("/api/auth/register", registerJson("accents", newEmail(), "é".repeat(37)))
                        )
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.password").value(containsString("72 bytes")));
    }

    @Test
    void motDePasseAvecAccentsEtEmojisFonctionne() throws Exception {
        String email = newEmail();
        String password = "Château🎮Cendrillon🎮";
        mockMvc.perform(postJson("/api/auth/register", registerJson("emoji", email, password)))
                .andExpect(status().isCreated());
        mockMvc.perform(postJson("/api/auth/login", loginJson(email, password)).with(fromIp()))
                .andExpect(status().isOk());
    }

    // ----- Connexion -----

    @Test
    void connexionPoseUnCookieSecuriseEtNeRenvoieJamaisLeMotDePasse() throws Exception {
        String email = register();

        mockMvc.perform(postJson("/api/auth/login", loginJson(email, PASSWORD)).with(fromIp()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(email))
                .andExpect(jsonPath("$.role").value("USER"))
                .andExpect(jsonPath("$.passwordHash").doesNotExist())
                .andExpect(jsonPath("$.password").doesNotExist())
                // Le cookie du token, avec tous ses attributs de sécurité (7 jours = 604 800 secondes)
                .andExpect(setsAccessTokenCookie(allOf(containsString("HttpOnly"), containsString("SameSite=Strict"),
                        containsString("Path=/"), containsString("Max-Age=604800"))))
                .andExpect(content().string(not(containsString("$2a$"))));  // début d'un hash BCrypt
    }

    @Test
    void meAvecLeCookieRenvoieLUtilisateurConnecte() throws Exception {
        String token = registerAndLogin();
        mockMvc.perform(get("/api/me").cookie(tokenCookie(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(containsString(DOMAIN)))
                .andExpect(jsonPath("$.username").exists());
    }

    @Test
    void mauvaisMotDePasseEtEmailInconnuDonnentLeMemeMessage() throws Exception {
        String email = register();

        mockMvc.perform(postJson("/api/auth/login", loginJson(email, "wrong password")).with(fromIp()))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.detail").value("Invalid email or password."));
        mockMvc.perform(postJson("/api/auth/login", loginJson(newEmail(), "wrong password")).with(fromIp()))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.detail").value("Invalid email or password."));
    }

    @Test
    void sixiemeTentativeRepond429MemeAvecLeBonMotDePasse() throws Exception {
        String email = register();
        for (int i = 0; i < 5; i++) {
            mockMvc.perform(postJson("/api/auth/login", loginJson(email, "wrong password")).with(fromIp()))
                    .andExpect(status().isUnauthorized());
        }
        mockMvc.perform(postJson("/api/auth/login", loginJson(email, PASSWORD)).with(fromIp()))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.detail").value("Too many attempts. Try again later."));
    }

    @Test
    void lEnTeteXForwardedForNePermetPasDeContournerLaLimite() throws Exception {
        String email = register();
        // Un attaquant change d'adresse "annoncée" à chaque essai : elle est ignorée
        for (int i = 0; i < 5; i++) {
            mockMvc.perform(postJson("/api/auth/login", loginJson(email, "wrong password"))
                            .with(fromIp()).header("X-Forwarded-For", "198.51.100." + i))
                    .andExpect(status().isUnauthorized());
        }
        mockMvc.perform(postJson("/api/auth/login", loginJson(email, PASSWORD))
                        .with(fromIp()).header("X-Forwarded-For", "198.51.100.99"))
                .andExpect(status().isTooManyRequests());
    }

    // ----- Étape 5d : cookies en production et Actuator -----

    // Les tests tournent sans le profil "dev" : c'est la configuration de la production qui s'applique.
    // Si quelqu'un passait cookie-secure à false par défaut, ces deux tests échoueraient.
    @Test
    void horsProfilDevLeCookieDeConnexionEstSecureHttpOnlyEtStrict() throws Exception {
        String email = register();
        mockMvc.perform(postJson("/api/auth/login", loginJson(email, PASSWORD)).with(fromIp()))
                .andExpect(status().isOk())
                .andExpect(setsAccessTokenCookie(allOf(
                        containsString("Secure"), containsString("HttpOnly"), containsString("SameSite=Strict"))));
    }

    // Pour le cookie CSRF, seulement "Secure" ici : MockMvc n'écrit pas l'attribut SameSite de ce cookie
    // (alors que Tomcat le fait). SameSite est vérifié sur un vrai serveur dans TrustedProxyIntegrationTest.
    @Test
    void horsProfilDevLeCookieCsrfEstSecure() throws Exception {
        mockMvc.perform(get("/api/auth/csrf"))
                .andExpect(status().isNoContent())
                .andExpect(header().stringValues(HttpHeaders.SET_COOKIE, hasItem(allOf(
                        startsWith("XSRF-TOKEN="), containsString("Secure")))));
    }

    // Healthcheck de Docker : sans connexion, et seulement le statut (aucun détail sur les bases)
    @Test
    void actuatorHealthRepondUpSansConnexionEtSansDetails() throws Exception {
        mockMvc.perform(get("/actuator/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"))
                .andExpect(jsonPath("$.components").doesNotExist())
                .andExpect(jsonPath("$.details").doesNotExist());
    }

    // Les autres points d'Actuator (variables d'environnement, beans…) ne sont pas publiés :
    // un visiteur reçoit 401 (refus par défaut), jamais leur contenu.
    @Test
    void lesAutresPointsDActuatorNeSontPasAccessibles() throws Exception {
        mockMvc.perform(get("/actuator/env")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/actuator/beans")).andExpect(status().isUnauthorized());
    }

    @Test
    void deconnexionSupprimeLeCookie() throws Exception {
        mockMvc.perform(csrfPost("/api/auth/logout"))
                .andExpect(status().isNoContent())
                .andExpect(setsAccessTokenCookie(containsString("Max-Age=0")));
    }

    // ----- Tokens refusés -----

    @Test
    void tokenExpireRepond401EtSupprimeLeCookie() throws Exception {
        String token = registerAndLogin();
        Instant past = Instant.now().minus(8, ChronoUnit.DAYS);
        String expired = jwtEncoder.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(),
                claims(userOf(token), past, past.plus(7, ChronoUnit.DAYS)))).getTokenValue();

        mockMvc.perform(get("/api/me").cookie(tokenCookie(expired)))
                .andExpect(status().isUnauthorized())
                .andExpect(setsAccessTokenCookie(containsString("Max-Age=0")));
    }

    @Test
    void tokenModifieRepond401() throws Exception {
        String token = registerAndLogin();
        // On remplace USER par ADMIN dans le contenu, sans pouvoir refaire la signature
        String[] parts = token.split("\\.");
        String forgedPayload = encodePart(decodePart(token, 1).replace("\"USER\"", "\"ADMIN\""));
        String forged = parts[0] + "." + forgedPayload + "." + parts[2];

        mockMvc.perform(get("/api/me").cookie(tokenCookie(forged))).andExpect(status().isUnauthorized());
    }

    @Test
    void tokenSigneAvecUneAutreCleRepond401() throws Exception {
        User user = userOf(registerAndLogin());
        JwtEncoder otherEncoder = NimbusJwtEncoder
                .withSecretKey(new SecretKeySpec(new byte[32], "HmacSHA256")).build();
        String token = otherEncoder.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(),
                claims(user, Instant.now(), Instant.now().plus(1, ChronoUnit.HOURS)))).getTokenValue();

        mockMvc.perform(get("/api/me").cookie(tokenCookie(token))).andExpect(status().isUnauthorized());
    }

    @Test
    void tokenSansSignatureAlgNoneRepond401() throws Exception {
        String token = registerAndLogin();
        // En-tête "alg: none" : un token qui prétend ne pas avoir besoin de signature
        String unsigned = encodePart("{\"alg\":\"none\"}") + "." + token.split("\\.")[1] + ".";

        mockMvc.perform(get("/api/me").cookie(tokenCookie(unsigned))).andExpect(status().isUnauthorized());
    }

    @Test
    void tokenDUneAncienneVersionRepond401() throws Exception {
        String token = registerAndLogin();
        mockMvc.perform(get("/api/me").cookie(tokenCookie(token))).andExpect(status().isOk());

        // Ce que feront le changement de mot de passe et la suppression du compte (3d)
        jdbcTemplate.update("UPDATE users SET token_version = token_version + 1 WHERE id = ?", userOf(token).getId());

        mockMvc.perform(get("/api/me").cookie(tokenCookie(token))).andExpect(status().isUnauthorized());
    }

    @Test
    void tokenDUnCompteSupprimeRepond401() throws Exception {
        String token = registerAndLogin();
        userRepository.deleteById(userOf(token).getId());

        mockMvc.perform(get("/api/me").cookie(tokenCookie(token))).andExpect(status().isUnauthorized());
    }

    // ----- Rôle ADMIN -----

    @Test
    void routesAdminRefuseesAUnUtilisateurEtAUnVisiteur() throws Exception {
        String token = registerAndLogin();
        mockMvc.perform(get("/api/admin/anything").cookie(tokenCookie(token)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.detail").value("Access denied."));
        mockMvc.perform(get("/api/admin/anything")).andExpect(status().isUnauthorized());
    }

    // OWASP A09 : chaque refus sur l'espace admin est écrit dans les logs, avec l'id du compte et l'IP
    @Test
    void refusAdminEcritsDansLesLogs(CapturedOutput output) throws Exception {
        String token = registerAndLogin();
        long id = userOf(token).getId();

        mockMvc.perform(get("/api/admin/anything").cookie(tokenCookie(token)).with(fromIp()))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/admin/anything").with(fromIp()))
                .andExpect(status().isUnauthorized());

        assertThat(output.getOut())
                .contains("Admin access refused: status=403 method=GET path=/api/admin/anything user=" + id + " ip=" + ip)
                .contains("Admin access refused: status=401 method=GET path=/api/admin/anything user=anonymous ip=" + ip);
    }

    @Test
    void refusHorsAdminPasEcritsDansCeLog(CapturedOutput output) throws Exception {
        mockMvc.perform(get("/api/me").with(fromIp())).andExpect(status().isUnauthorized());

        assertThat(output.getOut()).doesNotContain("Admin access refused");
    }

    // Les scripts de docs/admin.md, testés tels quels : le fichier SQL est lu, et la variable psql
    // :'email' est remplacée par un paramètre JDBC (?), comme psql l'envoie en valeur échappée.
    // Le test est lancé depuis le dossier backend/ (comme ./mvnw), d'où le chemin relatif.
    private List<Map<String, Object>> runAdminScript(String file, String email) throws Exception {
        String sql = Files.readString(Path.of("scripts", file)).replace(":'email'", "?");
        return jdbcTemplate.queryForList(sql, email);
    }

    private String login(String email) throws Exception {
        MvcResult result = mockMvc.perform(postJson("/api/auth/login", loginJson(email, PASSWORD)).with(fromIp()))
                .andExpect(status().isOk())
                .andReturn();
        return result.getResponse().getCookie("access_token").getValue();
    }

    @Test
    void scriptPromoteAdminDonneLeRoleEtDemandeUneReconnexion() throws Exception {
        String email = register();
        String oldToken = login(email);

        // L'email est tapé avec des majuscules : le script le met en minuscules, comme l'inscription
        List<Map<String, Object>> rows = runAdminScript("promote-admin.sql", email.toUpperCase(Locale.ROOT));
        assertThat(rows).hasSize(1);
        assertThat(rows.getFirst()).containsEntry("role", "ADMIN");

        // L'ancien token (rôle USER, ancienne version) est refusé : il faut se reconnecter
        mockMvc.perform(get("/api/me").cookie(tokenCookie(oldToken))).andExpect(status().isUnauthorized());

        // Le nouveau token passe la règle ADMIN : 404 parce que cette route n'existe pas, mais ni 401 ni 403
        String adminToken = login(email);
        mockMvc.perform(get("/api/me").cookie(tokenCookie(adminToken)))
                .andExpect(jsonPath("$.role").value("ADMIN"));
        mockMvc.perform(get("/api/admin/anything").cookie(tokenCookie(adminToken)))
                .andExpect(status().isNotFound());
    }

    @Test
    void scriptDemoteAdminRetireLeRoleToutDeSuite() throws Exception {
        String email = register();
        runAdminScript("promote-admin.sql", email);
        String adminToken = login(email);

        assertThat(runAdminScript("demote-admin.sql", email)).hasSize(1);

        // Le token ADMIN est refusé sans attendre son expiration, et le nouveau token est un USER
        mockMvc.perform(get("/api/admin/anything").cookie(tokenCookie(adminToken)))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/admin/anything").cookie(tokenCookie(login(email))))
                .andExpect(status().isForbidden());
    }

    @Test
    void scriptsAdminSansCompteNeChangentRien() throws Exception {
        String email = register();

        // Email inconnu : "UPDATE 0", aucune ligne
        assertThat(runAdminScript("promote-admin.sql", "nobody" + DOMAIN)).isEmpty();
        // demote sur un compte qui n'est pas ADMIN : rien ne change, sa version non plus
        int versionBefore = userRepository.findByEmail(email).orElseThrow().getTokenVersion();
        assertThat(runAdminScript("demote-admin.sql", email)).isEmpty();
        assertThat(userRepository.findByEmail(email).orElseThrow().getTokenVersion()).isEqualTo(versionBefore);
    }
}
