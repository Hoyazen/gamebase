package me.gamebase.config;

import java.time.Clock;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

// L'horloge de l'application, donnée aux services qui ont besoin de l'heure (tokens, limite des tentatives).
// Passer par un objet Clock plutôt qu'appeler Instant.now() partout permet aux tests d'utiliser
// une horloge fixe ou qu'ils avancent eux-mêmes.
@Configuration
public class TimeConfig {

    @Bean
    public Clock clock() {
        return Clock.systemUTC();
    }
}
