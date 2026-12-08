package me.gamebase.seed;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.time.Instant;
import java.time.ZoneOffset;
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
import me.gamebase.model.TierList;
import me.gamebase.model.TierListItem;
import me.gamebase.model.TierListTier;
import me.gamebase.repository.CategoryFilterRepository;
import me.gamebase.repository.CategoryRepository;
import me.gamebase.repository.EntryDetailRepository;
import me.gamebase.repository.EntryRepository;
import me.gamebase.repository.GameRepository;
import me.gamebase.repository.TierListItemRepository;
import me.gamebase.repository.TierListRepository;
import me.gamebase.repository.TierListTierRepository;
import me.gamebase.seed.GameSeed.CategorySeed;
import me.gamebase.seed.GameSeed.EntrySeed;
import me.gamebase.seed.GameSeed.FilterSeed;
import me.gamebase.seed.GameSeed.TierListSeed;
import me.gamebase.seed.GameSeed.TierSeed;
import tools.jackson.databind.json.JsonMapper;

// Jeu d'essai : remplit PostgreSQL et MongoDB depuis db/seed/*.json.
// Seulement en profil dev ou seed, jamais en prod ni en test. Relançable sans doublons (upsert par slug),
// les ids ne changent pas. Rien n'est supprimé, et une fiche modifiée par l'admin n'est plus touchée.
@Component
@Profile({"dev", "seed"})
public class DevDataSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DevDataSeeder.class);

    private final GameRepository gameRepository;
    private final CategoryRepository categoryRepository;
    private final CategoryFilterRepository categoryFilterRepository;
    private final EntryRepository entryRepository;
    private final EntryDetailRepository entryDetailRepository;
    private final TierListRepository tierListRepository;
    private final TierListTierRepository tierListTierRepository;
    private final TierListItemRepository tierListItemRepository;
    private final JsonMapper jsonMapper;
    // Tous les .json du dossier : ajouter un jeu = ajouter un fichier
    private final Resource[] seedFiles;

    public DevDataSeeder(GameRepository gameRepository,
                         CategoryRepository categoryRepository,
                         CategoryFilterRepository categoryFilterRepository,
                         EntryRepository entryRepository,
                         EntryDetailRepository entryDetailRepository,
                         TierListRepository tierListRepository,
                         TierListTierRepository tierListTierRepository,
                         TierListItemRepository tierListItemRepository,
                         JsonMapper jsonMapper,
                         @Value("classpath:db/seed/*.json") Resource[] seedFiles) {
        this.gameRepository = gameRepository;
        this.categoryRepository = categoryRepository;
        this.categoryFilterRepository = categoryFilterRepository;
        this.entryRepository = entryRepository;
        this.entryDetailRepository = entryDetailRepository;
        this.tierListRepository = tierListRepository;
        this.tierListTierRepository = tierListTierRepository;
        this.tierListItemRepository = tierListItemRepository;
        this.jsonMapper = jsonMapper;
        this.seedFiles = seedFiles;
    }

    // En cas d'erreur, PostgreSQL est annulé (pas MongoDB, mais il suffit de relancer)
    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        for (Resource file : seedFiles) {
            GameSeed seed = read(file);
            int entries = seedGame(seed);
            // sans accent : certaines consoles Windows les affichent mal
            log.info("Seed {}: {} categories, {} entries", seed.slug(), seed.categories().size(), entries);
        }
    }

    private GameSeed read(Resource file) {
        try (InputStream input = file.getInputStream()) {
            return jsonMapper.readValue(input, GameSeed.class);
        } catch (IOException exception) {
            throw new UncheckedIOException("Cannot read seed file " + file.getFilename(), exception);
        }
    }

    // Renvoie le nombre de fiches, pour le log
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
        game.setNotice(seed.notice());
        game.setTagline(seed.tagline());
        // absent du JSON = disponible
        game.setComingSoon(Boolean.TRUE.equals(seed.comingSoon()));
        game = gameRepository.save(game);

        int entries = 0;
        List<CategorySeed> categories = seed.categories();
        for (int position = 0; position < categories.size(); position++) {
            // position = rang dans le JSON
            entries += seedCategory(game, categories.get(position), position);
        }

        // Après les catégories : la tier list pointe vers des fiches
        if (seed.tierList() != null) {
            seedTierList(game, seed.tierList());
        }
        return entries;
    }

    // Tier list retrouvée par son titre (id stable) ; tiers et classement sont remplacés à chaque fois.
    private void seedTierList(Game game, TierListSeed seed) {
        // sinon la date changerait à chaque redémarrage
        if (seed.updatedAt() == null) {
            throw new IllegalStateException("Tier list '" + seed.title() + "' of " + game.getSlug() + " needs updatedAt");
        }
        Category category = categoryRepository.findByGameSlugAndSlug(game.getSlug(), seed.category())
                .orElseThrow(() -> new IllegalStateException(
                        "Tier list: category '" + seed.category() + "' not found in " + game.getSlug()));
        // "2026-11-25" -> minuit UTC
        Instant updatedAt = seed.updatedAt().atStartOfDay(ZoneOffset.UTC).toInstant();

        TierList tierList = tierListRepository.findByGameIdAndTitle(game.getId(), seed.title()).orElse(null);
        if (tierList == null) {
            tierList = new TierList(game, seed.title(), updatedAt);
        } else {
            tierList.setUpdatedAt(updatedAt);
        }
        tierList.setIntro(seed.intro());
        tierList.setPatch(seed.patch());
        tierList = tierListRepository.save(tierList);

        // flush : les DELETE partent avant les INSERT, sinon la contrainte UNIQUE refuserait le nouveau "SSS"
        tierListItemRepository.deleteAll(tierListItemRepository.findByTierListIdOrderByPositionAscIdAsc(tierList.getId()));
        tierListTierRepository.deleteAll(tierListTierRepository.findByTierListId(tierList.getId()));
        tierListItemRepository.flush();

        List<TierSeed> tiers = seed.tiers() != null ? seed.tiers() : List.of();
        for (TierSeed tier : tiers) {
            tierListTierRepository.save(new TierListTier(tierList, tier.tier(), tier.label(), tier.description()));

            List<String> slugs = tier.entries() != null ? tier.entries() : List.of();
            for (int position = 0; position < slugs.size(); position++) {
                String slug = slugs.get(position);
                // Slug inconnu : on arrête tout plutôt que d'oublier un personnage en silence
                Entry entry = entryRepository.findByCategoryIdAndSlug(category.getId(), slug)
                        .orElseThrow(() -> new IllegalStateException(
                                "Tier list: entry '" + slug + "' not found in category '" + seed.category() + "'"));
                tierListItemRepository.save(new TierListItem(tierList, entry, tier.tier(), position));
            }
        }
        log.info("Seed {}: tier list with {} tiers", game.getSlug(), tiers.size());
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
        category.setIntro(seed.intro());
        category.setItemName(seed.itemName());
        // valeur par défaut si le JSON n'en donne pas
        category.setCardStyle(seed.cardStyle() != null ? seed.cardStyle() : "card");
        category.setHasDetails(seed.hasDetails() == null || seed.hasDetails());
        category = categoryRepository.save(category);

        seedFilters(category, seed.filters());

        for (EntrySeed entry : seed.entries()) {
            seedEntry(game, category, entry);
        }
        return seed.entries().size();
    }

    // Filtres retrouvés par attribut. Ceux retirés du JSON sont supprimés (rien ne pointe vers eux).
    private void seedFilters(Category category, List<FilterSeed> seeds) {
        List<FilterSeed> wanted = seeds != null ? seeds : List.of();
        List<CategoryFilter> existing = categoryFilterRepository.findByCategoryId(category.getId());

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
        String image = "/images/" + game.getSlug() + "/" + category.getSlug() + "/" + seed.slug() + ".webp";

        Entry entry = entryRepository.findByCategoryIdAndSlug(category.getId(), seed.slug()).orElse(null);
        // Fiche modifiée par l'admin : on n'y touche plus, sinon chaque redémarrage effacerait son travail
        if (entry != null && entry.getUpdatedAt() != null) {
            log.info("Seed: entry {}/{}/{} was modified by an admin, left unchanged",
                    game.getSlug(), category.getSlug(), seed.slug());
            return;
        }
        if (entry == null) {
            entry = new Entry(category, seed.slug(), seed.name(), seed.rarity(), image);
        } else {
            entry.setName(seed.name());
            entry.setRarity(seed.rarity());
            entry.setImage(image);
        }
        entry.setReleaseDate(seed.releaseDate());
        entry.setShortName(seed.shortName());
        entryRepository.save(entry);

        // Détail Mongo seulement si le JSON en donne un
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
