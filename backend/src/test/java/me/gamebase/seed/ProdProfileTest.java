package me.gamebase.seed;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.ApplicationContext;
import org.springframework.test.context.ActiveProfiles;

// Le back de production normal (profil "prod" seul, comme dans docker-compose.prod.yml) ne charge
// JAMAIS le jeu d'essai : le chargeur n'existe pas dans ce profil (étape 5e).
// "test" est remis à côté de "prod" pour garder les réglages des bases de test (voir SeedProfileTest).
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
