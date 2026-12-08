package me.gamebase;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.UUID;

// Vraies requêtes HTTP vers le back : MockMvc ne passe pas par Tomcat, qui lit X-Forwarded-For.
final class RealHttpLogin {

    private final HttpClient client = HttpClient.newHttpClient();
    private final String baseUrl;

    RealHttpLogin(int port) {
        // pas "localhost", qui peut devenir ::1 en IPv6
        this.baseUrl = "http://127.0.0.1:" + port;
    }

    // Connexion ratée en annonçant une IP (comme Caddy). Email différent à chaque fois :
    // seule la limite par IP peut bloquer. Renvoie 401 ou 429.
    int failedLogin(String forwardedFor) throws IOException, InterruptedException {
        String xsrf = fetchCsrfToken();
        String body = """
                {"email":"%s@proxy-test.example","password":"wrong password"}"""
                .formatted("p" + UUID.randomUUID().toString().substring(0, 8));
        HttpRequest request = HttpRequest.newBuilder(URI.create(baseUrl + "/api/auth/login"))
                .header("Content-Type", "application/json")
                // cookie + en-tête, comme le front
                .header("Cookie", "XSRF-TOKEN=" + xsrf)
                .header("X-XSRF-TOKEN", xsrf)
                .header("X-Forwarded-For", forwardedFor)
                .POST(HttpRequest.BodyPublishers.ofString(body))
                .build();
        return client.send(request, HttpResponse.BodyHandlers.discarding()).statusCode();
    }

    // En-tête Set-Cookie complet du cookie XSRF-TOKEN
    String csrfSetCookie() throws IOException, InterruptedException {
        HttpRequest request = HttpRequest.newBuilder(URI.create(baseUrl + "/api/auth/csrf")).GET().build();
        HttpResponse<Void> response = client.send(request, HttpResponse.BodyHandlers.discarding());
        return response.headers().allValues("Set-Cookie").stream()
                .filter(value -> value.startsWith("XSRF-TOKEN="))
                .findFirst()
                .orElseThrow(() -> new IllegalStateException("no XSRF-TOKEN cookie"));
    }

    // "XSRF-TOKEN=abc; Path=/; …" -> "abc"
    private String fetchCsrfToken() throws IOException, InterruptedException {
        String setCookie = csrfSetCookie();
        return setCookie.substring("XSRF-TOKEN=".length(), setCookie.indexOf(';'));
    }
}
