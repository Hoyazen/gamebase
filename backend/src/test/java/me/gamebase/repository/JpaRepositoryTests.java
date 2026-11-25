package me.gamebase.repository;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.transaction.annotation.Transactional;

import me.gamebase.model.Category;
import me.gamebase.model.CategoryFilter;
import me.gamebase.model.Entry;
import me.gamebase.model.Game;
import me.gamebase.model.Tier;
import me.gamebase.model.TierList;
import me.gamebase.model.TierListItem;
import me.gamebase.model.TierListTier;

// Vérifie les requêtes des repositories JPA sur la vraie base PostgreSQL (Docker).
// @Transactional : chaque test est annulé à la fin (rollback), la base reste propre.
@SpringBootTest
@Transactional
class JpaRepositoryTests {

    @Autowired
    private GameRepository gameRepository;
    @Autowired
    private CategoryRepository categoryRepository;
    @Autowired
    private EntryRepository entryRepository;
    @Autowired
    private CategoryFilterRepository categoryFilterRepository;
    @Autowired
    private TierListRepository tierListRepository;
    @Autowired
    private TierListTierRepository tierListTierRepository;
    @Autowired
    private TierListItemRepository tierListItemRepository;

    private Game game;
    private Category weapons;
    private Category characters;

    // Jeu d'essai recréé avant chaque test : un jeu, deux catégories,
    // et le même slug "test-slug" dans les deux catégories.
    // "weapons" est créée en premier mais a la position 1 : characters (position 0) doit passer devant.
    @BeforeEach
    void setUp() {
        game = gameRepository.save(new Game("test-game", "Test Game", "A test game", null, null));
        weapons = categoryRepository.save(new Category(game, "weapons", "Weapons", null, null, 1));
        characters = categoryRepository.save(new Category(game, "characters", "Characters", null, null, 0));

        entryRepository.save(new Entry(weapons, "test-slug", "Test Weapon", (short) 5, null));
        entryRepository.save(new Entry(weapons, "another-weapon", "Another Weapon", (short) 4, null));
        entryRepository.save(new Entry(characters, "test-slug", "Test Character", (short) 5, null));
    }

    @Test
    void findBySlug_returnsTheGame() {
        assertThat(gameRepository.findBySlug("test-game"))
                .hasValueSatisfying(found -> assertThat(found.getDescription()).isEqualTo("A test game"));
    }

    @Test
    void findAllGames_putsAvailableGamesFirst_thenComingSoonGames_eachSortedByName() {
        // "A..." est avant "Test Game" par le nom, mais il est à venir : il doit passer après
        Game soon = new Game("a-coming-soon-game", "A Coming Soon Game", null, null, null);
        soon.setComingSoon(true);
        gameRepository.save(soon);
        gameRepository.save(new Game("b-test-game", "B Test Game", null, null, null));

        // La base peut déjà contenir les jeux du jeu d'essai : on ne garde que ceux du test
        List<String> slugs = gameRepository.findAllByOrderByComingSoonAscNameAsc().stream()
                .map(Game::getSlug)
                .filter(slug -> List.of("test-game", "b-test-game", "a-coming-soon-game").contains(slug))
                .toList();

        assertThat(slugs).containsExactly("b-test-game", "test-game", "a-coming-soon-game");
    }

    @Test
    void findBySlug_returnsEmptyWhenGameDoesNotExist() {
        assertThat(gameRepository.findBySlug("unknown-game")).isEmpty();
    }

    @Test
    void existsBySlug_returnsTrueOnlyForAnExistingGame() {
        assertThat(gameRepository.existsBySlug("test-game")).isTrue();
        assertThat(gameRepository.existsBySlug("unknown-game")).isFalse();
    }

    @Test
    void findByGameSlugAndSlug_returnsTheCategoryOfThisGame() {
        assertThat(categoryRepository.findByGameSlugAndSlug("test-game", "weapons"))
                .hasValueSatisfying(category -> assertThat(category.getId()).isEqualTo(weapons.getId()));
    }

    @Test
    void findByGameSlugAndSlug_returnsEmptyForAnotherGame() {
        assertThat(categoryRepository.findByGameSlugAndSlug("unknown-game", "weapons")).isEmpty();
    }

    @Test
    void findByGameIdOrderByPositionAscIdAsc_sortsByPositionFirst() {
        // weapons a été créée avant characters, mais characters a une position plus petite
        assertThat(categoryRepository.findByGameIdOrderByPositionAscIdAsc(game.getId()))
                .extracting(Category::getSlug)
                .containsExactly("characters", "weapons");
    }

    @Test
    void findByGameIdOrderByPositionAscIdAsc_sortsByIdWhenPositionsAreEqual() {
        // Même position que weapons (1) mais créée après : elle passe derrière weapons
        categoryRepository.save(new Category(game, "artefacts", "Artefacts", null, null, 1));

        assertThat(categoryRepository.findByGameIdOrderByPositionAscIdAsc(game.getId()))
                .extracting(Category::getSlug)
                .containsExactly("characters", "weapons", "artefacts");
    }

    @Test
    void cardStyle_rejectsAValueOutsideTheCheckConstraint() {
        weapons.setCardStyle("big");

        // saveAndFlush : envoie l'UPDATE tout de suite, pour que PostgreSQL applique la contrainte
        // chk_categories_card_style maintenant (et pas au rollback de fin de test)
        assertThatThrownBy(() -> categoryRepository.saveAndFlush(weapons))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void cardStyle_acceptsPortrait() {
        weapons.setCardStyle("portrait");

        // V7 a ajouté 'portrait' à la contrainte : aucune erreur
        categoryRepository.saveAndFlush(weapons);
    }

    @Test
    void findByCategoryGameId_returnsAllFiltersOfTheGameSortedByPosition() {
        // "role" créé en premier mais en position 1 : "element" (position 0) passe devant
        categoryFilterRepository.save(new CategoryFilter(characters, "role", "Role", "roles", 1));
        categoryFilterRepository.save(new CategoryFilter(characters, "element", "Element", "elements", 0));
        categoryFilterRepository.save(new CategoryFilter(weapons, "identity", "Identity", "identities", 0));
        // Filtre d'un autre jeu : ne doit pas apparaître
        Game other = gameRepository.save(new Game("other-game", "Other", null, null, null));
        Category otherCategory = categoryRepository.save(new Category(other, "characters", "Characters", null, null, 0));
        categoryFilterRepository.save(new CategoryFilter(otherCategory, "element", "Element", null, 0));

        // Tri par position puis par id : element (0), identity (0, créé après), role (1)
        assertThat(categoryFilterRepository.findByCategoryGameIdOrderByPositionAscIdAsc(game.getId()))
                .extracting(CategoryFilter::getAttribute)
                .containsExactly("element", "identity", "role");
    }

    @Test
    void categoryFilter_rejectsTheSameAttributeTwiceInACategory() {
        categoryFilterRepository.save(new CategoryFilter(characters, "element", "Element", null, 0));

        // uq_category_filters_category_attribute : un seul filtre "element" par catégorie
        assertThatThrownBy(() -> categoryFilterRepository.saveAndFlush(
                new CategoryFilter(characters, "element", "Element again", null, 1)))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void findByCategoryIdOrderByRarityDescNameAsc_returnsOnlyThisCategorySortedByRarityThenName() {
        // setUp : "Test Weapon" (5★) et "Another Weapon" (4★). On ajoute une autre 5★ et une sans rareté.
        entryRepository.save(new Entry(weapons, "best-weapon", "Best Weapon", (short) 5, null));
        entryRepository.save(new Entry(weapons, "no-rarity", "A No Rarity Weapon", null, null));

        List<Entry> entries = entryRepository.findByCategoryIdOrderByRarityDescNameAsc(weapons.getId());

        // 5★ d'abord (par nom), puis 4★, et la fiche sans rareté à la fin malgré son nom en "A"
        // (sans default_null_ordering=last, PostgreSQL l'aurait mise en premier avec DESC).
        // Le personnage "test-slug" ne doit pas apparaître dans les armes.
        assertThat(entries).extracting(Entry::getName)
                .containsExactly("Best Weapon", "Test Weapon", "Another Weapon", "A No Rarity Weapon");
    }

    @Test
    void findFirstByReleaseDate_returnsTheMostRecentDatedEntry() {
        Entry older = entryRepository.save(new Entry(characters, "older", "Older", (short) 4, null));
        older.setReleaseDate(LocalDate.of(2026, 1, 10));
        Entry newer = entryRepository.save(new Entry(characters, "newer", "Newer", (short) 5, null));
        newer.setReleaseDate(LocalDate.of(2026, 6, 1));
        // "test-slug" (créé dans setUp) n'a pas de date : il est ignoré

        assertThat(entryRepository.findFirstByCategoryIdAndReleaseDateIsNotNullOrderByReleaseDateDescIdDesc(characters.getId()))
                .hasValueSatisfying(entry -> assertThat(entry.getSlug()).isEqualTo("newer"));
    }

    @Test
    void findFirstByReleaseDate_isEmptyWhenNoEntryHasADate() {
        assertThat(entryRepository.findFirstByCategoryIdAndReleaseDateIsNotNullOrderByReleaseDateDescIdDesc(weapons.getId()))
                .isEmpty();
    }

    // ----- Tier lists (V1 et V9) -----

    @Test
    void findFirstTierList_returnsTheMostRecentlyUpdatedOfTheGame() {
        tierListRepository.save(new TierList(game, "Old", Instant.parse("2026-01-01T00:00:00Z")));
        tierListRepository.save(new TierList(game, "New", Instant.parse("2026-11-25T00:00:00Z")));
        // Tier list d'un autre jeu, plus récente encore : ne doit pas être choisie
        Game other = gameRepository.save(new Game("other-game", "Other", null, null, null));
        tierListRepository.save(new TierList(other, "Other", Instant.parse("2027-01-01T00:00:00Z")));

        assertThat(tierListRepository.findFirstByGameIdOrderByUpdatedAtDescIdDesc(game.getId()))
                .hasValueSatisfying(tierList -> assertThat(tierList.getTitle()).isEqualTo("New"));
    }

    @Test
    void existsByGameId_isTrueOnlyWhenTheGameHasATierList() {
        assertThat(tierListRepository.existsByGameId(game.getId())).isFalse();

        tierListRepository.save(new TierList(game, "Tier list", Instant.now()));

        assertThat(tierListRepository.existsByGameId(game.getId())).isTrue();
    }

    @Test
    void tierListTexts_areSavedInTheV9Columns() {
        TierList tierList = new TierList(game, "Tier list", Instant.now());
        tierList.setIntro("Every character ranked.");
        tierList.setPatch("CBT2");
        tierListRepository.saveAndFlush(tierList);

        assertThat(tierListRepository.findById(tierList.getId())).hasValueSatisfying(found -> {
            assertThat(found.getIntro()).isEqualTo("Every character ranked.");
            assertThat(found.getPatch()).isEqualTo("CBT2");
        });
    }

    @Test
    void findTierListItems_sortsByPosition_andLoadsTheEntryAndItsCategory() {
        TierList tierList = tierListRepository.save(new TierList(game, "Tier list", Instant.now()));
        Entry alf = entryRepository.save(new Entry(characters, "alf", "Alf", (short) 4, null));
        Entry argos = entryRepository.save(new Entry(characters, "argos", "Argos", (short) 4, null));
        // Alf est enregistré en premier, mais il a la position 1 : Argos (0) passe devant
        tierListItemRepository.save(new TierListItem(tierList, alf, Tier.B, 1));
        tierListItemRepository.save(new TierListItem(tierList, argos, Tier.B, 0));

        List<TierListItem> items = tierListItemRepository.findByTierListIdOrderByPositionAscIdAsc(tierList.getId());

        assertThat(items).extracting(item -> item.getEntry().getSlug()).containsExactly("argos", "alf");
        // L'enum est relu depuis le texte "B" de la base
        assertThat(items.get(0).getTier()).isEqualTo(Tier.B);
        assertThat(items.get(0).getEntry().getCategory().getSlug()).isEqualTo("characters");
    }

    @Test
    void tierListTier_rejectsTheSameTierTwiceInATierList() {
        TierList tierList = tierListRepository.save(new TierList(game, "Tier list", Instant.now()));
        tierListTierRepository.save(new TierListTier(tierList, Tier.SSS, "Top of the meta", null));

        // uq_tier_list_tiers_list_tier : un seul libellé "SSS" par tier list
        assertThatThrownBy(() -> tierListTierRepository.saveAndFlush(
                new TierListTier(tierList, Tier.SSS, "Again", null)))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void findByTierListId_returnsOnlyTheTiersOfThisTierList() {
        TierList tierList = tierListRepository.save(new TierList(game, "Tier list", Instant.now()));
        TierList otherList = tierListRepository.save(new TierList(game, "Other", Instant.now()));
        tierListTierRepository.save(new TierListTier(tierList, Tier.S, "Excellent", "Outstanding picks."));
        tierListTierRepository.save(new TierListTier(otherList, Tier.A, "Strong", null));

        assertThat(tierListTierRepository.findByTierListId(tierList.getId()))
                .extracting(TierListTier::getLabel)
                .containsExactly("Excellent");
    }

    @Test
    void findByCategoryIdAndSlug_returnsTheRightEntryWhenSlugExistsInTwoCategories() {
        // Même slug dans deux catégories : la catégorie fait la différence
        assertThat(entryRepository.findByCategoryIdAndSlug(weapons.getId(), "test-slug"))
                .hasValueSatisfying(entry -> assertThat(entry.getName()).isEqualTo("Test Weapon"));
        assertThat(entryRepository.findByCategoryIdAndSlug(characters.getId(), "test-slug"))
                .hasValueSatisfying(entry -> assertThat(entry.getName()).isEqualTo("Test Character"));
    }
}
