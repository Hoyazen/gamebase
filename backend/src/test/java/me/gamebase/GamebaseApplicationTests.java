package me.gamebase;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

// Vérifie que l'application démarre en entier : configuration correcte,
// connexion à PostgreSQL et à MongoDB, migrations Flyway valides.
// Ce test a besoin que les deux bases de TEST tournent (docker compose --profile test up -d).
@SpringBootTest
class GamebaseApplicationTests {

    @Test
    void contextLoads() {
        // Pas de code : le test échoue tout seul si le démarrage de Spring échoue.
    }
}
