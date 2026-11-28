package me.gamebase.seed;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.tuple;

import java.io.IOException;
import java.io.InputStream;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.Resource;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.transaction.annotation.Transactional;

import me.gamebase.model.Category;
import me.gamebase.model.CategoryFilter;
import me.gamebase.model.Entry;
import me.gamebase.model.EntryDetail;
import me.gamebase.model.Game;
import me.gamebase.model.Tier;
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
import me.gamebase.seed.GameSeed.TierSeed;
import tools.jackson.databind.json.JsonMapper;

// Vérifie que le jeu d'essai est relançable sans doublons, sur les vraies bases (Docker).
//
// Les tests ne tournent pas en profil "dev" : le DevDataSeeder n'est donc pas lancé au démarrage,
// et on le crée nous-mêmes avec un petit fichier d'essai (jeu "test-seed-game").
// Ainsi, le nettoyage ne touche jamais les vraies données de Silver Palace.
// PostgreSQL : annulé par @Transactional (rollback). MongoDB : supprimé dans @AfterEach.
@SpringBootTest
@Transactional
// Capture la console : sert à vérifier le log d'une fiche laissée telle quelle
@ExtendWith(OutputCaptureExtension.class)
class DevDataSeederTest {

    private static final String TEST_GAME = "test-seed-game";

    @Autowired
    private GameRepository gameRepository;
    @Autowired
    private CategoryRepository categoryRepository;
    @Autowired
    private CategoryFilterRepository categoryFilterRepository;
    @Autowired
    private EntryRepository entryRepository;
    @Autowired
    private EntryDetailRepository entryDetailRepository;
    @Autowired
    private TierListRepository tierListRepository;
    @Autowired
    private TierListTierRepository tierListTierRepository;
    @Autowired
    private TierListItemRepository tierListItemRepository;
    @Autowired
    private JsonMapper jsonMapper;
    @Autowired
    private MongoTemplate mongoTemplate;

    @AfterEach
    void cleanUpMongo() {
        mongoTemplate.remove(Query.query(Criteria.where("game").is(TEST_GAME)), EntryDetail.class);
    }

    // Crée un seeder qui ne lit que le fichier donné (au lieu de db/seed/*.json)
    private DevDataSeeder seederWith(String file) {
        return new DevDataSeeder(gameRepository, categoryRepository, categoryFilterRepository, entryRepository,
                entryDetailRepository, tierListRepository, tierListTierRepository, tierListItemRepository,
                jsonMapper, new Resource[] { new ClassPathResource(file) });
    }

    private void run(DevDataSeeder seeder) {
        seeder.run(new DefaultApplicationArguments());
    }

    @Test
    void runningTwice_createsNoDuplicates() {
        DevDataSeeder seeder = seederWith("seed-test/test-seed-game.json");

        run(seeder);
        Game game = gameRepository.findBySlug(TEST_GAME).orElseThrow();
        Long heroId = findEntry("characters", "hero").getId();

        run(seeder);

        // Toujours un seul jeu, avec le même id
        assertThat(gameRepository.findAll()).filteredOn(g -> g.getSlug().equals(TEST_GAME)).hasSize(1);
        assertThat(gameRepository.findBySlug(TEST_GAME).orElseThrow().getId()).isEqualTo(game.getId());
        // Toujours 2 catégories, 2 personnages et 1 arme
        List<Category> categories = categoryRepository.findByGameIdOrderByPositionAscIdAsc(game.getId());
        assertThat(categories).extracting(Category::getSlug).containsExactly("characters", "weapons");
        assertThat(entryRepository.findByCategoryIdOrderByRarityDescNameAsc(categories.get(0).getId())).hasSize(2);
        assertThat(entryRepository.findByCategoryIdOrderByRarityDescNameAsc(categories.get(1).getId())).hasSize(1);
        // La fiche garde son id : les favoris qui pointent vers elle sont conservés
        assertThat(findEntry("characters", "hero").getId()).isEqualTo(heroId);
        // Un seul document MongoDB (seule la fiche "hero" des personnages a des données)
        assertThat(countMongoDocuments()).isEqualTo(1);
    }

    @Test
    void runningWithAChangedFile_updatesInsteadOfDuplicating() {
        run(seederWith("seed-test/test-seed-game.json"));
        Long heroId = findEntry("characters", "hero").getId();

        // Version 2 : description, nom, détail MongoDB et ordre des catégories changés
        run(seederWith("seed-test/test-seed-game-v2.json"));

        Game game = gameRepository.findBySlug(TEST_GAME).orElseThrow();
        assertThat(game.getDescription()).isEqualTo("Second version");
        // La version 2 n'a plus d'avertissement : il est effacé, pas gardé de la version 1
        assertThat(game.getNotice()).isNull();
        // Les catégories ont échangé leur place dans le fichier : leur position suit
        assertThat(categoryRepository.findByGameIdOrderByPositionAscIdAsc(game.getId()))
                .extracting(Category::getSlug).containsExactly("weapons", "characters");
        // Même fiche (même id), nom mis à jour
        Entry hero = findEntry("characters", "hero");
        assertThat(hero.getId()).isEqualTo(heroId);
        assertThat(hero.getName()).isEqualTo("Hero (updated)");
        // Le document MongoDB est mis à jour, pas dupliqué
        assertThat(countMongoDocuments()).isEqualTo(1);
        assertThat(entryDetailRepository.findByGameAndCategoryAndSlug(TEST_GAME, "characters", "hero"))
                .hasValueSatisfying(detail -> assertThat(detail.getData()).containsEntry("element", "glacies"));
    }

    // Une fiche modifiée par l'admin (updated_at rempli) n'est plus touchée par le jeu d'essai :
    // ni sa ligne PostgreSQL, ni son document MongoDB. Les autres fiches sont mises à jour comme avant.
    @Test
    void anEntryModifiedByAnAdmin_isLeftUnchanged(CapturedOutput output) {
        run(seederWith("seed-test/test-seed-game.json"));
        // Ce que fait AdminEntryService : nouveau nom, nouveau détail, updated_at rempli
        Entry hero = findEntry("characters", "hero");
        hero.setName("Edited by admin");
        hero.setUpdatedAt(Instant.parse("2026-11-27T10:00:00Z"));
        entryRepository.saveAndFlush(hero);
        EntryDetail detail = entryDetailRepository
                .findByGameAndCategoryAndSlug(TEST_GAME, "characters", "hero").orElseThrow();
        detail.setData(Map.of("element", "edited"));
        entryDetailRepository.save(detail);

        // La version 2 du fichier change le nom et le détail de ce personnage
        run(seederWith("seed-test/test-seed-game-v2.json"));

        Entry after = findEntry("characters", "hero");
        assertThat(after.getName()).isEqualTo("Edited by admin");
        assertThat(after.getUpdatedAt()).isEqualTo(Instant.parse("2026-11-27T10:00:00Z"));
        assertThat(entryDetailRepository.findByGameAndCategoryAndSlug(TEST_GAME, "characters", "hero"))
                .hasValueSatisfying(d -> assertThat(d.getData()).isEqualTo(Map.of("element", "edited")));
        // L'arme "hero", jamais modifiée par l'admin, suit toujours le fichier (nom changé, nom court retiré)
        Entry sword = findEntry("weapons", "hero");
        assertThat(sword.getName()).isEqualTo("Hero Sword");
        assertThat(sword.getShortName()).isNull();
        // Et le seeder le dit dans les logs
        assertThat(output.getOut())
                .contains("Seed: entry test-seed-game/characters/hero was modified by an admin, left unchanged");
    }

    @Test
    void entryImage_followsTheProjectConvention() {
        run(seederWith("seed-test/test-seed-game.json"));

        assertThat(findEntry("weapons", "hero").getImage())
                .isEqualTo("/images/test-seed-game/weapons/hero.webp");
    }

    @Test
    void releaseDate_isSavedWhenGivenAndEmptyOtherwise() {
        run(seederWith("seed-test/test-seed-game.json"));

        assertThat(findEntry("characters", "hero").getReleaseDate()).isEqualTo(LocalDate.of(2026, 11, 1));
        assertThat(findEntry("characters", "sidekick").getReleaseDate()).isNull();
    }

    @Test
    void gameNotice_isSaved() {
        run(seederWith("seed-test/test-seed-game.json"));

        assertThat(gameRepository.findBySlug(TEST_GAME).orElseThrow().getNotice()).isEqualTo("Beta data");
    }

    @Test
    void tagline_andComingSoon_areSaved_andResetWhenNoLongerInTheFile() {
        run(seederWith("seed-test/test-seed-game.json"));

        Game game = gameRepository.findBySlug(TEST_GAME).orElseThrow();
        assertThat(game.getTagline()).isEqualTo("Characters · Weapons");
        assertThat(game.isComingSoon()).isTrue();

        // Version 2 : les deux champs ont disparu du fichier -> null et false (jeu disponible)
        run(seederWith("seed-test/test-seed-game-v2.json"));

        game = gameRepository.findBySlug(TEST_GAME).orElseThrow();
        assertThat(game.getTagline()).isNull();
        assertThat(game.isComingSoon()).isFalse();
    }

    // Le fichier de Genshin Impact : un jeu annoncé, sans catégorie
    @Test
    void genshinImpactSeedFile_isAComingSoonGameWithoutCategories() throws IOException {
        GameSeed seed;
        try (InputStream input = new ClassPathResource("db/seed/genshin-impact.json").getInputStream()) {
            seed = jsonMapper.readValue(input, GameSeed.class);
        }

        assertThat(seed.slug()).isEqualTo("genshin-impact");
        assertThat(seed.comingSoon()).isTrue();
        assertThat(seed.categories()).isEmpty();
    }

    @Test
    void shortName_isSavedWhenGivenAndEmptyOtherwise() {
        run(seederWith("seed-test/test-seed-game.json"));

        assertThat(findEntry("weapons", "hero").getShortName()).isEqualTo("Sword");
        assertThat(findEntry("characters", "hero").getShortName()).isNull();
    }

    @Test
    void displaySettings_areSavedWhenGivenAndResetToDefaultsOtherwise() {
        run(seederWith("seed-test/test-seed-game.json"));

        // Version 1 : les armes ont des réglages, les personnages non (valeurs par défaut)
        Category weapons = categoryRepository.findByGameSlugAndSlug(TEST_GAME, "weapons").orElseThrow();
        assertThat(weapons.getCardStyle()).isEqualTo("tile");
        assertThat(weapons.isHasDetails()).isFalse();
        Category characters = categoryRepository.findByGameSlugAndSlug(TEST_GAME, "characters").orElseThrow();
        assertThat(characters.getCardStyle()).isEqualTo("card");
        assertThat(characters.isHasDetails()).isTrue();

        // Version 2 : les réglages des armes ont disparu du fichier, ils reviennent aux valeurs par défaut
        run(seederWith("seed-test/test-seed-game-v2.json"));

        weapons = categoryRepository.findByGameSlugAndSlug(TEST_GAME, "weapons").orElseThrow();
        assertThat(weapons.getCardStyle()).isEqualTo("card");
        assertThat(weapons.isHasDetails()).isTrue();
    }

    @Test
    void filters_areSavedInOrder_updatedByAttribute_andRemovedWhenNoLongerInTheFile() {
        DevDataSeeder seeder = seederWith("seed-test/test-seed-game.json");
        run(seeder);
        run(seeder);

        // Deux lancements : toujours 2 filtres, dans l'ordre du fichier
        List<CategoryFilter> filters = characterFilters();
        assertThat(filters).extracting(CategoryFilter::getAttribute).containsExactly("element", "role");
        assertThat(filters.get(0).getIconFolder()).isEqualTo("elements");
        Long roleId = filters.get(1).getId();

        // Version 2 : "element" a disparu du fichier, "role" a un nouveau titre et plus d'icônes
        run(seederWith("seed-test/test-seed-game-v2.json"));

        filters = characterFilters();
        assertThat(filters).extracting(CategoryFilter::getAttribute).containsExactly("role");
        CategoryFilter role = filters.get(0);
        // Même ligne (même id), mise à jour
        assertThat(role.getId()).isEqualTo(roleId);
        assertThat(role.getLabel()).isEqualTo("Class");
        assertThat(role.getIconFolder()).isNull();
        assertThat(role.getPosition()).isZero();
    }

    // ----- Tier list -----

    @Test
    void tierList_isSavedWithItsTiersAndEntriesInOrder() {
        run(seederWith("seed-test/test-seed-game.json"));

        TierList tierList = findTierList();
        assertThat(tierList.getIntro()).isEqualTo("First ranking");
        assertThat(tierList.getPatch()).isEqualTo("1.0");
        // La date du fichier devient le début de cette journée en UTC
        assertThat(tierList.getUpdatedAt()).isEqualTo(Instant.parse("2026-11-25T00:00:00Z"));
        // Les 3 tiers du fichier, y compris D qui n'a pas de fiche
        assertThat(tierListTierRepository.findByTierListId(tierList.getId()))
                .extracting(TierListTier::getTier, TierListTier::getLabel)
                .containsExactlyInAnyOrder(tuple(Tier.A, "Strong"), tuple(Tier.SSS, "Top"), tuple(Tier.D, "Niche"));
        assertThat(tierListItemRepository.findByTierListIdOrderByPositionAscIdAsc(tierList.getId()))
                .extracting(item -> item.getEntry().getSlug(), TierListItem::getTier)
                .containsExactlyInAnyOrder(tuple("hero", Tier.SSS), tuple("sidekick", Tier.A));
    }

    @Test
    void tierList_runningTwice_keepsItsId_andCreatesNoDuplicates() {
        DevDataSeeder seeder = seederWith("seed-test/test-seed-game.json");
        run(seeder);
        Long tierListId = findTierList().getId();

        run(seeder);

        // Une seule tier list pour le jeu, avec le même id
        Game game = gameRepository.findBySlug(TEST_GAME).orElseThrow();
        assertThat(tierListRepository.findAll()).filteredOn(list -> list.getGame().getId().equals(game.getId()))
                .hasSize(1);
        assertThat(findTierList().getId()).isEqualTo(tierListId);
        // Le classement est remplacé, pas ajouté une deuxième fois
        assertThat(tierListTierRepository.findByTierListId(tierListId)).hasSize(3);
        assertThat(tierListItemRepository.findByTierListIdOrderByPositionAscIdAsc(tierListId)).hasSize(2);
    }

    @Test
    void tierList_withAChangedFile_replacesTheRanking() {
        run(seederWith("seed-test/test-seed-game.json"));
        Long tierListId = findTierList().getId();

        // Version 2 : un seul tier S avec les deux personnages, plus d'intro ni de patch
        run(seederWith("seed-test/test-seed-game-v2.json"));

        TierList tierList = findTierList();
        assertThat(tierList.getId()).isEqualTo(tierListId);
        assertThat(tierList.getIntro()).isNull();
        assertThat(tierList.getPatch()).isNull();
        assertThat(tierList.getUpdatedAt()).isEqualTo(Instant.parse("2026-12-01T00:00:00Z"));
        // SSS, A et D ont disparu du fichier : ils sont supprimés
        assertThat(tierListTierRepository.findByTierListId(tierListId))
                .extracting(TierListTier::getTier).containsExactly(Tier.S);
        // Les deux personnages sont en S, dans l'ordre du fichier (sidekick puis hero)
        List<TierListItem> items = tierListItemRepository.findByTierListIdOrderByPositionAscIdAsc(tierListId);
        assertThat(items).extracting(item -> item.getEntry().getSlug()).containsExactly("sidekick", "hero");
        assertThat(items).extracting(TierListItem::getTier).containsOnly(Tier.S);
        assertThat(items).extracting(TierListItem::getPosition).containsExactly(0, 1);
    }

    @Test
    void tierList_withAnUnknownSlug_stopsWithAClearMessage() {
        DevDataSeeder seeder = seederWith("seed-test/test-seed-game-bad-tier-list.json");

        // "heroo" est une faute de frappe : le chargement s'arrête au lieu d'oublier la fiche
        assertThatThrownBy(() -> run(seeder))
                .isInstanceOf(IllegalStateException.class)
                .hasMessage("Tier list: entry 'heroo' not found in category 'characters'");
    }

    // Vérifie le vrai fichier Silver Palace sans rien écrire en base :
    // il se lit sans erreur et contient bien les données de la maquette.
    @Test
    void silverPalaceSeedFile_isValid() throws IOException {
        GameSeed seed;
        try (InputStream input = new ClassPathResource("db/seed/silver-palace.json").getInputStream()) {
            seed = jsonMapper.readValue(input, GameSeed.class);
        }

        assertThat(seed.slug()).isEqualTo("silver-palace");
        // L'avertissement des fiches (encadré "Note" de la maquette)
        assertThat(seed.notice()).contains("CBT2");
        // La ligne de la carte de l'accueil ; le jeu est disponible (champ absent = false)
        assertThat(seed.tagline()).isEqualTo("Characters · Tier list · Guides · Builds");
        assertThat(seed.comingSoon()).isNull();
        assertThat(seed.categories()).extracting(CategorySeed::slug)
                .containsExactly("characters", "weapons", "artefacts", "epiphanies", "catalysts");
        // 13 personnages, 38 armes, 12 artefacts, 30 epiphanies, 17 catalysts
        assertThat(seed.categories()).extracting(category -> category.entries().size())
                .containsExactly(13, 38, 12, 30, 17);
        // Chaque catégorie a les textes de sa page de liste
        assertThat(seed.categories()).allSatisfy(category -> {
            assertThat(category.intro()).as(category.slug()).isNotBlank();
            assertThat(category.itemName()).as(category.slug()).isNotBlank();
        });
        // Réglages d'affichage des listes, comme les maquettes (null = valeur par défaut)
        assertThat(seed.categories()).extracting(CategorySeed::cardStyle)
                .containsExactly("portrait", null, "tile", "contain", "tile");
        // Seuls les personnages ont des filtres en plus de la rareté : élément puis rôle
        assertThat(seed.categories().get(0).filters()).extracting(FilterSeed::attribute)
                .containsExactly("element", "role");
        assertThat(seed.categories().subList(1, 5)).allSatisfy(category -> assertThat(category.filters()).isNull());
        assertThat(seed.categories()).extracting(CategorySeed::hasDetails)
                .containsExactly(null, null, null, null, false);
        // Chaque arme a son nom court ("The Bloodbath Mystery" -> "Bloodbath")
        assertThat(seed.categories().get(1).entries())
                .allSatisfy(weapon -> assertThat(weapon.name()).isEqualTo("The " + weapon.shortName() + " Mystery"));

        // Les 6 armes "Saviour" de la maquette (Bloodbath et ses "Related weapons")
        assertThat(seed.categories().get(1).entries())
                .filteredOn(weapon -> weapon.data() != null && "saviour".equals(weapon.data().get("identity")))
                .extracting(EntrySeed::slug)
                .containsExactlyInAnyOrder("bloodbath", "fine-stitches", "ivory-tower", "would-be-adults",
                        "blade-wind", "bullet");

        for (CategorySeed category : seed.categories()) {
            // Slugs valides (même règle que l'API) et uniques dans leur catégorie
            assertThat(category.entries()).extracting(EntrySeed::slug)
                    .allMatch(slug -> slug.matches("^[a-z0-9]+(-[a-z0-9]+)*$"))
                    .doesNotHaveDuplicates();
        }

        // Chaque personnage a ses variantes d'image dans data.images, selon la convention
        // /images/<jeu>/characters/<slug>_card.webp et <slug>_full.webp
        CategorySeed characters = seed.categories().get(0);
        for (EntrySeed character : characters.entries()) {
            String base = "/images/silver-palace/characters/" + character.slug();
            assertThat(character.data()).as(character.slug())
                    .extractingByKey("images")
                    .isEqualTo(Map.of("card", base + "_card.webp", "full", base + "_full.webp"));
            // Chaque personnage a son élément, son rôle et son identité (des slugs, comme les noms des icônes)
            for (String key : List.of("element", "role", "identity")) {
                assertThat(character.data().get(key)).as(character.slug() + " " + key)
                        .isInstanceOf(String.class)
                        .matches(value -> ((String) value).matches("^[a-z]+(-[a-z]+)*$"));
            }
        }

        // La tier list de la maquette : les 6 tiers dans l'ordre, chacun avec son libellé et sa description
        GameSeed.TierListSeed tierList = seed.tierList();
        assertThat(tierList.patch()).isEqualTo("CBT2");
        assertThat(tierList.updatedAt()).isEqualTo(LocalDate.of(2026, 11, 25));
        assertThat(tierList.category()).isEqualTo("characters");
        assertThat(tierList.tiers()).extracting(TierSeed::tier)
                .containsExactly(Tier.SSS, Tier.S, Tier.A, Tier.B, Tier.C, Tier.D);
        assertThat(tierList.tiers()).allSatisfy(tier -> {
            assertThat(tier.label()).as(tier.tier().name()).isNotBlank();
            assertThat(tier.description()).as(tier.tier().name()).isNotBlank();
        });
        assertThat(tierList.tiers().get(0).entries()).containsExactly("cinderella");
        // Les 13 personnages sont classés, chacun une seule fois (ce que demande uq_tier_list_items_list_entry)
        List<String> ranked = tierList.tiers().stream().flatMap(tier -> tier.entries().stream()).toList();
        assertThat(ranked).doesNotHaveDuplicates()
                .containsExactlyInAnyOrderElementsOf(characters.entries().stream().map(EntrySeed::slug).toList());
    }

    private TierList findTierList() {
        Game game = gameRepository.findBySlug(TEST_GAME).orElseThrow();
        return tierListRepository.findByGameIdAndTitle(game.getId(), "Tier list").orElseThrow();
    }

    private Entry findEntry(String categorySlug, String entrySlug) {
        Category category = categoryRepository.findByGameSlugAndSlug(TEST_GAME, categorySlug).orElseThrow();
        return entryRepository.findByCategoryIdAndSlug(category.getId(), entrySlug).orElseThrow();
    }

    // Les filtres de la catégorie "characters" du jeu de test, triés comme sur la page
    private List<CategoryFilter> characterFilters() {
        Game game = gameRepository.findBySlug(TEST_GAME).orElseThrow();
        return categoryFilterRepository.findByCategoryGameIdOrderByPositionAscIdAsc(game.getId());
    }

    private long countMongoDocuments() {
        return mongoTemplate.count(Query.query(Criteria.where("game").is(TEST_GAME)), EntryDetail.class);
    }
}
