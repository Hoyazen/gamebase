package me.gamebase.seed;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.ApplicationContext;
import org.springframework.test.context.ActiveProfiles;

// En prod seule, le jeu d'essai n'existe pas. "test" reste pour les réglages des bases de test.
@SpringBootTest
@ActiveProfiles({"test", "prod"})
class ProdProfileTest {

    @Autowired
    private ApplicationContext context;

    @Test
    void leProfilProdNeChargePasLeJeuDEssai() {
        assertThat(context.getBeansOfType(DevDataSeeder.class)).isEmpty();
    }
}
