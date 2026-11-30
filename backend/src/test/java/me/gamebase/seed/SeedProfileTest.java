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

// Profil "seed" (étape 5e) : chargement des données de départ en production.
//
// @ActiveProfiles REMPLACE le profil "test" imposé par Maven : il faut donc le remettre ("test", "seed"),
// sinon les réglages des bases de test ne seraient plus lus.
// Le jeu d'essai est chargé pour de vrai dans les bases de test, au démarrage du contexte.
// (L'arrêt de l'application après le chargement est dans GamebaseApplication.main, que les tests
// n'appellent pas : le test ne s'arrête donc pas tout seul.)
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
        // …et l'application n'est pas une application web (spring.main.web-application-type=none)
        assertThat(context).isNotInstanceOf(WebApplicationContext.class);
        // Les données des fichiers db/seed/*.json sont en base
        assertThat(gameRepository.findBySlug("silver-palace")).isPresent();
        assertThat(entryRepository.count()).isGreaterThanOrEqualTo(110);
    }
}
