package me.gamebase;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.UUID;

// Outil des tests du proxy de confiance (étape 5d) : envoie de VRAIES requêtes HTTP au back démarré
// sur un port libre (webEnvironment = RANDOM_PORT).
//
// Pourquoi pas MockMvc comme les autres tests : MockMvc appelle Spring directement, sans passer par Tomcat.
// Or c'est Tomcat (son RemoteIpValve) qui lit X-Forwarded-For en production. Pour le tester, il faut
// un vrai serveur et un vrai client. HttpClient fait partie du JDK : aucune dépendance de plus.
final class RealHttpLogin {

    private final HttpClient client = HttpClient.newHttpClient();
    private final String baseUrl;

    RealHttpLogin(int port) {
        // 127.0.0.1 et pas "localhost" : localhost peut être résolu en IPv6 (::1), et les tests
        // doivent savoir exactement de quelle adresse vient la connexion.
        this.baseUrl = "http://127.0.0.1:" + port;
    }

    // Tentative de connexion avec un email inconnu, en annonçant forwardedFor dans X-Forwarded-For
    // (comme le fait Caddy). Renvoie le code HTTP : 401 (échec compté) ou 429 (bloqué).
    // Email différent à chaque fois : seule la limite par IP (20 échecs) peut bloquer, pas celle par email (5).
    int failedLogin(String forwardedFor) throws IOException, InterruptedException {
        String xsrf = fetchCsrfToken();
        String body = """
                {"email":"%s@proxy-test.example","password":"wrong password"}"""
                .formatted("p" + UUID.randomUUID().toString().substring(0, 8));
        HttpRequest request = HttpRequest.newBuilder(URI.create(baseUrl + "/api/auth/login"))
                .header("Content-Type", "application/json")
                // Token CSRF : le cookie et la même valeur dans l'en-tête, comme le front
                .header("Cookie", "XSRF-TOKEN=" + xsrf)
                .header("X-XSRF-TOKEN", xsrf)
                .header("X-Forwarded-For", forwardedFor)
                .POST(HttpRequest.BodyPublishers.ofString(body))
                .build();
        return client.send(request, HttpResponse.BodyHandlers.discarding()).statusCode();
    }

    // GET /api/auth/csrf : l'en-tête Set-Cookie complet du cookie XSRF-TOKEN, tel qu'écrit par Tomcat
    // (par exemple "XSRF-TOKEN=abc; Path=/; Secure; SameSite=Strict")
    String csrfSetCookie() throws IOException, InterruptedException {
        HttpRequest request = HttpRequest.newBuilder(URI.create(baseUrl + "/api/auth/csrf")).GET().build();
        HttpResponse<Void> response = client.send(request, HttpResponse.BodyHandlers.discarding());
        return response.headers().allValues("Set-Cookie").stream()
                .filter(value -> value.startsWith("XSRF-TOKEN="))
                .findFirst()
                .orElseThrow(() -> new IllegalStateException("no XSRF-TOKEN cookie"));
    }

    // La valeur seule du token : "XSRF-TOKEN=abc; Path=/; …" -> "abc"
    private String fetchCsrfToken() throws IOException, InterruptedException {
        String setCookie = csrfSetCookie();
        return setCookie.substring("XSRF-TOKEN=".length(), setCookie.indexOf(';'));
    }
}
