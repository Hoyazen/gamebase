package me.gamebase;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.scheduling.annotation.EnableScheduling;

// Point d'entrée de l'API. @EnableScheduling pour les nettoyages planifiés.
@SpringBootApplication
@EnableScheduling
public class GamebaseApplication {

    public static void main(String[] args) {
        ConfigurableApplicationContext context = SpringApplication.run(GamebaseApplication.class, args);

        // Profil seed : les données sont chargées pendant run(), puis on s'arrête
        // (sinon les tâches planifiées garderaient l'application allumée).
        if (context.getEnvironment().matchesProfiles("seed")) {
            System.exit(SpringApplication.exit(context));
        }
    }
}
