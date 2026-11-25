package me.gamebase.repository;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import me.gamebase.model.Category;
import me.gamebase.model.Entry;
import me.gamebase.model.Game;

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

    private Category weapons;
    private Category characters;

    // Jeu d'essai recréé avant chaque test : un jeu, deux catégories,
    // et le même slug "test-slug" dans les deux catégories.
    @BeforeEach
    void setUp() {
        Game game = gameRepository.save(new Game("test-game", "Test Game", null, null));
        weapons = categoryRepository.save(new Category(game, "weapons", "Weapons"));
        characters = categoryRepository.save(new Category(game, "characters", "Characters"));

        entryRepository.save(new Entry(weapons, "test-slug", "Test Weapon", (short) 5, null));
        entryRepository.save(new Entry(weapons, "another-weapon", "Another Weapon", (short) 4, null));
        entryRepository.save(new Entry(characters, "test-slug", "Test Character", (short) 5, null));
    }

    @Test
    void findBySlug_returnsTheGame() {
        assertThat(gameRepository.findBySlug("test-game"))
                .hasValueSatisfying(game -> assertThat(game.getName()).isEqualTo("Test Game"));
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
    void findByCategoryIdOrderByNameAsc_returnsOnlyThisCategorySortedByName() {
        List<Entry> entries = entryRepository.findByCategoryIdOrderByNameAsc(weapons.getId());

        // Le personnage "test-slug" ne doit pas apparaître dans les armes
        assertThat(entries).extracting(Entry::getName)
                .containsExactly("Another Weapon", "Test Weapon");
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
