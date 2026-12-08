package me.gamebase.seed;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.ApplicationContext;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.web.context.WebApplicationContext;

import me.gamebase.repository.EntryRepository;
import me.gamebase.repository.GameRepository;

// Profil seed. @ActiveProfiles remplace le profil "test" de Maven : on le remet.
// main() n'est pas appelé ici, donc le test ne s'arrête pas après le chargement.
@SpringBootTest
@ActiveProfiles({"test", "seed"})
class SeedProfileTest {

    @Autowired
    private ApplicationContext context;
    @Autowired
    private GameRepository gameRepository;
    @Autowired
    private EntryRepository entryRepository;

    @Test
    void leProfilSeedChargeLesDonneesSansServeurWeb() {
        // Le chargeur existe dans ce profil…
        assertThat(context.getBeansOfType(DevDataSeeder.class)).hasSize(1);
        // …sans serveur web
        assertThat(context).isNotInstanceOf(WebApplicationContext.class);
        assertThat(gameRepository.findBySlug("silver-palace")).isPresent();
        assertThat(entryRepository.count()).isGreaterThanOrEqualTo(110);
    }
}
