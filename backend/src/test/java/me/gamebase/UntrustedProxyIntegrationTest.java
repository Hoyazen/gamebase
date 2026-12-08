package me.gamebase;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;

// Proxy non reconnu : un client qui écrit lui-même X-Forwarded-For ne contourne pas la limite.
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

        // les adresses annoncées sont ignorées, tout compte pour 127.0.0.1
        for (int i = 0; i < 20; i++) {
            assertThat(http.failedLogin("198.51.100." + i)).isEqualTo(401);
        }
        // Une 21e adresse inventée ne contourne pas la limite
        assertThat(http.failedLogin("198.51.100.99")).isEqualTo(429);
    }
}
