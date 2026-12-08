package me.gamebase;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

// L'application démarre en entier (config, bases, migrations). Demande les bases de test Docker.
@SpringBootTest
class GamebaseApplicationTests {

    @Test
    void contextLoads() {
        // échoue tout seul si Spring ne démarre pas
    }
}
