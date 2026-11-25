package me.gamebase.seed;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import me.gamebase.model.Category;
import me.gamebase.model.CategoryFilter;
import me.gamebase.model.Entry;
import me.gamebase.model.EntryDetail;
import me.gamebase.model.Game;
import me.gamebase.repository.CategoryFilterRepository;
import me.gamebase.repository.CategoryRepository;
import me.gamebase.repository.EntryDetailRepository;
import me.gamebase.repository.EntryRepository;
import me.gamebase.repository.GameRepository;
import me.gamebase.seed.GameSeed.CategorySeed;
import me.gamebase.seed.GameSeed.EntrySeed;
import me.gamebase.seed.GameSeed.FilterSeed;
import tools.jackson.databind.json.JsonMapper;

// Jeu d'essai : remplit PostgreSQL et MongoDB à partir des fichiers db/seed/*.json.
//
// @Profile("dev") : Spring ne crée cette classe que si le profil "dev" est actif
//   (./mvnw spring-boot:run -Dspring-boot.run.profiles=dev). En production et dans les tests,
//   elle n'existe pas : impossible de remplir une vraie base avec des données d'essai par erreur.
// ApplicationRunner : Spring appelle run() une fois au démarrage, après Flyway (les tables existent).
//
// Relançable sans doublons ("upsert") : pour chaque élément, on cherche s'il existe déjà par son slug.
// S'il existe, on le met à jour ; sinon, on le crée. Les ids ne changent pas, donc les favoris
// et les tier lists qui pointent vers ces fiches sont conservés.
// Rien n'est supprimé : une fiche retirée du JSON reste en base.
@Component
@Profile("dev")
public class DevDataSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DevDataSeeder.class);

    private final GameRepository gameRepository;
    private final CategoryRepository categoryRepository;
    private final CategoryFilterRepository categoryFilterRepository;
    private final EntryRepository entryRepository;
    private final EntryDetailRepository entryDetailRepository;
    // Outil de Jackson qui transforme le JSON en objets Java (fourni par Spring Boot)
    private final JsonMapper jsonMapper;
    // Les fichiers à charger. @Value avec "*" : Spring trouve tous les .json du dossier,
    // donc ajouter un jeu = ajouter un fichier, sans toucher au code.
    private final Resource[] seedFiles;

    public DevDataSeeder(GameRepository gameRepository,
                         CategoryRepository categoryRepository,
                         CategoryFilterRepository categoryFilterRepository,
                         EntryRepository entryRepository,
                         EntryDetailRepository entryDetailRepository,
                         JsonMapper jsonMapper,
                         @Value("classpath:db/seed/*.json") Resource[] seedFiles) {
        this.gameRepository = gameRepository;
        this.categoryRepository = categoryRepository;
        this.categoryFilterRepository = categoryFilterRepository;
        this.entryRepository = entryRepository;
        this.entryDetailRepository = entryDetailRepository;
        this.jsonMapper = jsonMapper;
        this.seedFiles = seedFiles;
    }

    // @Transactional : toutes les écritures PostgreSQL d'un lancement forment un seul bloc.
    // En cas d'erreur, rien n'est enregistré dans PostgreSQL (MongoDB, lui, n'est pas annulé :
    // relancer le jeu d'essai corrige alors la situation, puisqu'il est relançable).
    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        for (Resource file : seedFiles) {
            GameSeed seed = read(file);
            int entries = seedGame(seed);
            // Message en anglais, sans accent : certaines consoles Windows affichent mal les accents
            log.info("Seed {}: {} categories, {} entries", seed.slug(), seed.categories().size(), entries);
        }
    }

    private GameSeed read(Resource file) {
        // try-with-resources : le fichier est fermé automatiquement, même en cas d'erreur
        try (InputStream input = file.getInputStream()) {
            return jsonMapper.readValue(input, GameSeed.class);
        } catch (IOException exception) {
            throw new UncheckedIOException("Cannot read seed file " + file.getFilename(), exception);
        }
    }

    // Renvoie le nombre de fiches traitées (pour le message de log)
    private int seedGame(GameSeed seed) {
        Game game = gameRepository.findBySlug(seed.slug()).orElse(null);
        if (game == null) {
            game = new Game(seed.slug(), seed.name(), seed.description(), seed.logo(), seed.banner());
        } else {
            game.setName(seed.name());
            game.setDescription(seed.description());
            game.setLogo(seed.logo());
            game.setBanner(seed.banner());
        }
        // Champs facultatifs, réglés dans les deux cas (création ou mise à jour)
        game.setNotice(seed.notice());
        game.setTagline(seed.tagline());
        // Absent du JSON : jeu disponible (false), comme la valeur par défaut de la base
        game.setComingSoon(Boolean.TRUE.equals(seed.comingSoon()));
        // save : INSERT pour un nouveau jeu, UPDATE pour un jeu existant
        game = gameRepository.save(game);

        int entries = 0;
        List<CategorySeed> categories = seed.categories();
        for (int position = 0; position < categories.size(); position++) {
            // La position d'une catégorie = son rang dans le fichier JSON
            entries += seedCategory(game, categories.get(position), position);
        }
        return entries;
    }

    private int seedCategory(Game game, CategorySeed seed, int position) {
        Category category = categoryRepository.findByGameSlugAndSlug(game.getSlug(), seed.slug()).orElse(null);
        if (category == null) {
            category = new Category(game, seed.slug(), seed.name(), seed.description(), seed.image(), position);
        } else {
            category.setName(seed.name());
            category.setDescription(seed.description());
            category.setImage(seed.image());
            category.setPosition(position);
        }
        // Champs facultatifs, réglés dans les deux cas (création ou mise à jour)
        category.setIntro(seed.intro());
        category.setItemName(seed.itemName());
        // Réglages d'affichage : la valeur par défaut si le JSON n'en donne pas
        category.setCardStyle(seed.cardStyle() != null ? seed.cardStyle() : "card");
        category.setHasDetails(seed.hasDetails() == null || seed.hasDetails());
        category = categoryRepository.save(category);

        seedFilters(category, seed.filters());

        for (EntrySeed entry : seed.entries()) {
            seedEntry(game, category, entry);
        }
        return seed.entries().size();
    }

    // Filtres de la catégorie : mis à jour par leur attribut ("element"), créés s'ils sont nouveaux.
    // Contrairement aux fiches, un filtre retiré du JSON est supprimé : rien ne pointe vers un filtre
    // (pas de favori, pas de tier list), et un filtre oublié en base resterait affiché sur la page.
    private void seedFilters(Category category, List<FilterSeed> seeds) {
        // Champ absent du JSON = aucun filtre
        List<FilterSeed> wanted = seeds != null ? seeds : List.of();
        List<CategoryFilter> existing = categoryFilterRepository.findByCategoryId(category.getId());

        // Suppression des filtres qui ne sont plus dans le JSON
        for (CategoryFilter filter : existing) {
            boolean stillWanted = wanted.stream().anyMatch(seed -> seed.attribute().equals(filter.getAttribute()));
            if (!stillWanted) {
                categoryFilterRepository.delete(filter);
            }
        }

        for (int position = 0; position < wanted.size(); position++) {
            FilterSeed seed = wanted.get(position);
            CategoryFilter filter = existing.stream()
                    .filter(item -> item.getAttribute().equals(seed.attribute()))
                    .findFirst()
                    .orElse(null);
            if (filter == null) {
                filter = new CategoryFilter(category, seed.attribute(), seed.label(), seed.iconFolder(), position);
            } else {
                filter.setLabel(seed.label());
                filter.setIconFolder(seed.iconFolder());
                filter.setPosition(position);
            }
            categoryFilterRepository.save(filter);
        }
    }

    private void seedEntry(Game game, Category category, EntrySeed seed) {
        // Chemin de l'image selon la convention du projet : /images/<jeu>/<catégorie>/<slug>.webp
        String image = "/images/" + game.getSlug() + "/" + category.getSlug() + "/" + seed.slug() + ".webp";

        Entry entry = entryRepository.findByCategoryIdAndSlug(category.getId(), seed.slug()).orElse(null);
        if (entry == null) {
            entry = new Entry(category, seed.slug(), seed.name(), seed.rarity(), image);
        } else {
            entry.setName(seed.name());
            entry.setRarity(seed.rarity());
            entry.setImage(image);
        }
        // Champs facultatifs : null si le JSON n'en donne pas (dans les deux cas, création ou mise à jour)
        entry.setReleaseDate(seed.releaseDate());
        entry.setShortName(seed.shortName());
        entryRepository.save(entry);

        // Détail MongoDB : seulement si le JSON en donne un pour cette fiche
        if (seed.data() != null) {
            EntryDetail detail = entryDetailRepository
                    .findByGameAndCategoryAndSlug(game.getSlug(), category.getSlug(), seed.slug())
                    .orElse(null);
            if (detail == null) {
                detail = new EntryDetail(game.getSlug(), category.getSlug(), seed.slug(), seed.data());
            } else {
                detail.setData(seed.data());
            }
            entryDetailRepository.save(detail);
        }
    }
}
