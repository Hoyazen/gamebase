package me.gamebase;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;

// Proxy de confiance (étape 5d), cas de l'attaque : la requête NE vient PAS d'un proxy de confiance.
//
// La lecture de X-Forwarded-For est activée, mais la liste des proxys de confiance ne contient pas
// 127.0.0.1 (la seule adresse acceptée, 10.255.255.254, n'envoie rien ici). Un client qui écrit lui-même
// X-Forwarded-For, en changeant de valeur à chaque essai, ne doit pas échapper à la limite.
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
        "server.forward-headers-strategy=native",
        "server.tomcat.remoteip.internal-proxies=10\\.255\\.255\\.254"
})
class UntrustedProxyIntegrationTest {

    @LocalServerPort
    private int port;

    @Test
    void unXForwardedForEnvoyeParUnClientNonDeConfianceEstIgnore() throws Exception {
        RealHttpLogin http = new RealHttpLogin(port);

        // 20 échecs, chacun en annonçant une adresse différente : elles sont toutes ignorées,
        // les 20 échecs comptent pour la vraie adresse de la connexion (127.0.0.1)
        for (int i = 0; i < 20; i++) {
            assertThat(http.failedLogin("198.51.100." + i)).isEqualTo(401);
        }
        // Une 21e adresse inventée ne contourne pas la limite
        assertThat(http.failedLogin("198.51.100.99")).isEqualTo(429);
    }
}
