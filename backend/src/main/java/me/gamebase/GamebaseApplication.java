package me.gamebase;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.scheduling.annotation.EnableScheduling;

// Point d'entrée de l'API.
// @SpringBootApplication demande à Spring de chercher les classes du projet
// (contrôleurs, services, repositories…) dans ce package et ses sous-packages,
// et de configurer automatiquement les outils présents dans le pom.xml.
// @EnableScheduling : active les tâches @Scheduled (nettoyage de LoginAttemptService,
// purge nocturne du journal des admins dans AuditService).
@SpringBootApplication
@EnableScheduling
public class GamebaseApplication {

    public static void main(String[] args) {
        ConfigurableApplicationContext context = SpringApplication.run(GamebaseApplication.class, args);

        // Profil "seed" (étape 5e) : chargement des données de départ en production, lancé à la main.
        // Le jeu d'essai s'exécute pendant run() (DevDataSeeder, ApplicationRunner), sans serveur web
        // (application-seed.properties). Ensuite, on arrête l'application : sans ça, elle resterait
        // allumée à cause des tâches planifiées (@EnableScheduling), et la commande ne rendrait jamais la main.
        // SpringApplication.exit ferme proprement le contexte (connexions aux bases) et donne le code de
        // sortie : 0 si tout s'est bien passé. Si le chargement échoue, run() lance une exception et
        // l'application s'arrête avec une erreur, avant d'arriver ici.
        if (context.getEnvironment().matchesProfiles("seed")) {
            System.exit(SpringApplication.exit(context));
        }
    }
}
