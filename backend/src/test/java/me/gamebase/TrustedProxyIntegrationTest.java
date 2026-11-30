package me.gamebase;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;

// Proxy de confiance (étape 5d), cas normal de la production : la requête vient de Caddy.
//
// Ici, le "proxy de confiance" est 127.0.0.1 (le test lui-même), comme le sous-réseau Docker de Caddy
// dans application-prod.properties. Tomcat doit donc lire la vraie IP dans X-Forwarded-For.
// Vrai serveur sur un port libre (RANDOM_PORT) : voir RealHttpLogin.
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
        "server.forward-headers-strategy=native",
        "server.tomcat.remoteip.internal-proxies=127\\.0\\.0\\.1"
})
class TrustedProxyIntegrationTest {

    @LocalServerPort
    private int port;

    @Test
    void laLimiteParIpUtiliseLaVraieAdresseDonneeParLeProxy() throws Exception {
        RealHttpLogin http = new RealHttpLogin(port);

        // 20 échecs pour le visiteur 203.0.113.10 (adresse réservée à la documentation)
        for (int i = 0; i < 20; i++) {
            assertThat(http.failedLogin("203.0.113.10")).isEqualTo(401);
        }
        // Le 21e essai de CE visiteur est bloqué…
        assertThat(http.failedLogin("203.0.113.10")).isEqualTo(429);
        // …mais un autre visiteur, qui passe pourtant par le même proxy, ne l'est pas.
        // Sans la lecture de X-Forwarded-For, tout le monde aurait l'IP du proxy et serait bloqué.
        assertThat(http.failedLogin("203.0.113.11")).isEqualTo(401);
    }

    // Cookie CSRF écrit par le vrai Tomcat, réglé comme en production (sans le profil "dev").
    // Vérifié ici plutôt qu'avec MockMvc, qui n'écrit pas l'attribut SameSite de ce cookie.
    @Test
    void surUnVraiServeurLeCookieCsrfEstSecureEtStrict() throws Exception {
        String setCookie = new RealHttpLogin(port).csrfSetCookie();
        assertThat(setCookie).contains("Secure").contains("SameSite=Strict");
    }
}
