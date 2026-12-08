package me.gamebase;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;

// Proxy de confiance, cas normal : 127.0.0.1 joue le rôle de Caddy, Tomcat lit X-Forwarded-For.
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

        // 203.0.113.x : adresses réservées à la documentation
        for (int i = 0; i < 20; i++) {
            assertThat(http.failedLogin("203.0.113.10")).isEqualTo(401);
        }
        // Le 21e essai de CE visiteur est bloqué…
        assertThat(http.failedLogin("203.0.113.10")).isEqualTo(429);
        // …mais pas un autre visiteur derrière le même proxy
        assertThat(http.failedLogin("203.0.113.11")).isEqualTo(401);
    }

    // SameSite vérifié ici, MockMvc ne l'écrit pas sur ce cookie
    @Test
    void surUnVraiServeurLeCookieCsrfEstSecureEtStrict() throws Exception {
        String setCookie = new RealHttpLogin(port).csrfSetCookie();
        assertThat(setCookie).contains("Secure").contains("SameSite=Strict");
    }
}
