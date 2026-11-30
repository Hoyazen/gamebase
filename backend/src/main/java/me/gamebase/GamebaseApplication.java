package me.gamebase;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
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
        SpringApplication.run(GamebaseApplication.class, args);
    }
}
