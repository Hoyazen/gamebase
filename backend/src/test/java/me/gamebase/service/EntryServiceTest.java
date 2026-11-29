package me.gamebase.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.verifyNoMoreInteractions;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import me.gamebase.dto.EntryDetailDto;
import me.gamebase.dto.EntrySummaryDto;
import me.gamebase.model.Category;
import me.gamebase.model.Entry;
import me.gamebase.model.EntryDetail;
import me.gamebase.model.Game;
import me.gamebase.repository.CategoryRepository;
import me.gamebase.repository.EntryDetailRepository;
import me.gamebase.repository.EntryRepository;
import me.gamebase.repository.GameRepository;

// Test unitaire d'EntryService : les 4 repositories sont remplacés par des mocks.
@ExtendWith(MockitoExtension.class)
class EntryServiceTest {

    private static final String GAME = "silver-palace";
    private static final String CATEGORY = "weapons";
    private static final Long CATEGORY_ID = 10L;

    @Mock
    private GameRepository gameRepository;
    @Mock
    private CategoryRepository categoryRepository;
    @Mock
    private EntryRepository entryRepository;
    @Mock
    private EntryDetailRepository entryDetailRepository;

    @InjectMocks
    private EntryService entryService;

    private Category weapons;

    @BeforeEach
    void setUp() {
        weapons = new Category(new Game(GAME, "Silver Palace", null, null, null), CATEGORY, "Weapons", null, null, 1);
        // Sans base de données, personne ne génère l'id : on le fixe à la main.
        // ReflectionTestUtils (fourni par spring-test) écrit dans un champ privé, uniquement pour les tests.
        ReflectionTestUtils.setField(weapons, "id", CATEGORY_ID);
    }

    // Le jeu et la catégorie existent (utilisé par les tests où ce n'est pas ce qu'on vérifie)
    private void gameAndCategoryExist() {
        when(gameRepository.existsBySlug(GAME)).thenReturn(true);
        when(categoryRepository.findByGameSlugAndSlug(GAME, CATEGORY)).thenReturn(Optional.of(weapons));
    }

    // ----- getEntries -----

    @Test
    void getEntries_returnsTheEntriesOfTheCategory() {
        gameAndCategoryExist();
        when(entryRepository.findByCategoryIdOrderByRarityDescNameAsc(CATEGORY_ID)).thenReturn(List.of(
                new Entry(weapons, "bloodbath", "Bloodbath", (short) 5, "/images/bloodbath.webp")));

        List<EntrySummaryDto> entries = entryService.getEntries(GAME, CATEGORY);

        // Pas de détail MongoDB (le mock renvoie une liste vide) : attributs vides
        assertThat(entries).containsExactly(
                new EntrySummaryDto("bloodbath", "Bloodbath", null, (short) 5, "/images/bloodbath.webp", Map.of(), null));
    }

    @Test
    void getEntries_addsTheSimpleValuesOfEachDetailAsAttributes_withOneMongoQuery() {
        gameAndCategoryExist();
        when(entryRepository.findByCategoryIdOrderByRarityDescNameAsc(CATEGORY_ID)).thenReturn(List.of(
                new Entry(weapons, "bloodbath", "Bloodbath", (short) 5, null),
                new Entry(weapons, "chivalry", "Chivalry", (short) 5, null)));
        when(entryDetailRepository.findByGameAndCategory(GAME, CATEGORY)).thenReturn(List.of(
                new EntryDetail(GAME, CATEGORY, "bloodbath", Map.of(
                        "identity", "saviour",
                        "stats", List.of(Map.of("stat", "ATK", "value", "2,400")),
                        "effect", Map.of("name", Map.of("en", "The Bloodbath"))))));

        List<EntrySummaryDto> entries = entryService.getEntries(GAME, CATEGORY);

        // Seule la valeur simple est gardée : la liste (stats) et l'objet (effect) restent dans la fiche complète
        assertThat(entries.get(0).attributes()).isEqualTo(Map.of("identity", "saviour"));
        // Une fiche sans document MongoDB a des attributs vides, pas null
        assertThat(entries.get(1).attributes()).isEmpty();
        // Une seule requête MongoDB pour toute la liste, aucune requête par fiche
        verify(entryDetailRepository).findByGameAndCategory(GAME, CATEGORY);
        verifyNoMoreInteractions(entryDetailRepository);
    }

    @Test
    void getEntries_keepsFlatObjectsButNotNestedOnes() {
        gameAndCategoryExist();
        when(entryRepository.findByCategoryIdOrderByRarityDescNameAsc(CATEGORY_ID)).thenReturn(List.of(
                new Entry(weapons, "bloodbath", "Bloodbath", (short) 5, null)));
        when(entryDetailRepository.findByGameAndCategory(GAME, CATEGORY)).thenReturn(List.of(
                new EntryDetail(GAME, CATEGORY, "bloodbath", Map.of(
                        "summary", Map.of("en", "Short effect."),
                        "images", Map.of("card", "/card.webp", "full", "/full.webp"),
                        "effect", Map.of("name", Map.of("en", "The Bloodbath"),
                                "refinements", List.of(Map.of("en", "R1")))))));

        List<EntrySummaryDto> entries = entryService.getEntries(GAME, CATEGORY);

        // Objets plats gardés en entier : le texte traduit (toutes les langues) et les images.
        // "effect" contient un objet et une liste : il reste dans la fiche complète.
        assertThat(entries.get(0).attributes()).isEqualTo(Map.of(
                "summary", Map.of("en", "Short effect."),
                "images", Map.of("card", "/card.webp", "full", "/full.webp")));
    }

    @Test
    void getEntries_throwsNotFoundWhenGameDoesNotExist() {
        when(gameRepository.existsBySlug("unknown")).thenReturn(false);

        assertThatThrownBy(() -> entryService.getEntries("unknown", CATEGORY))
                .isInstanceOf(NotFoundException.class)
                .hasMessage("Game 'unknown' not found");
        // Le jeu n'existe pas : le service ne doit même pas chercher la catégorie
        verifyNoInteractions(categoryRepository);
    }

    @Test
    void getEntries_throwsNotFoundWhenCategoryDoesNotExistInThisGame() {
        when(gameRepository.existsBySlug(GAME)).thenReturn(true);
        when(categoryRepository.findByGameSlugAndSlug(GAME, "unknown")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> entryService.getEntries(GAME, "unknown"))
                .isInstanceOf(NotFoundException.class)
                .hasMessage("Category 'unknown' not found in game 'silver-palace'");
    }

    // ----- getListAttributes -----

    @Test
    void getListAttributes_returnsTheAttributesOfEachDetailBySlug() {
        when(entryDetailRepository.findByGameAndCategory(GAME, "characters")).thenReturn(List.of(
                new EntryDetail(GAME, "characters", "cinderella", Map.of(
                        "element", "ignis",
                        "skills", List.of(Map.of("name", "Slash"))))));

        // Rangés par slug, avec la même règle que les listes : la liste "skills" n'est pas gardée.
        // Pas de vérification du jeu ni de la catégorie ici : l'appelant (TierListService) les connaît déjà.
        assertThat(entryService.getListAttributes(GAME, "characters"))
                .isEqualTo(Map.of("cinderella", Map.of("element", "ignis")));
    }

    // ----- getEntry -----

    @Test
    void getEntry_returnsTheEntryWithItsMongoData() {
        gameAndCategoryExist();
        when(entryRepository.findByCategoryIdAndSlug(CATEGORY_ID, "bloodbath")).thenReturn(Optional.of(
                new Entry(weapons, "bloodbath", "Bloodbath", (short) 5, null)));
        when(entryDetailRepository.findByGameAndCategoryAndSlug(GAME, CATEGORY, "bloodbath")).thenReturn(Optional.of(
                new EntryDetail(GAME, CATEGORY, "bloodbath", Map.of("stats", Map.of("atk", 48)))));

        EntryDetailDto entry = entryService.getEntry(GAME, CATEGORY, "bloodbath");

        assertThat(entry).isEqualTo(new EntryDetailDto(GAME, CATEGORY, "bloodbath", "Bloodbath",
                (short) 5, null, Map.of("stats", Map.of("atk", 48)), null));
    }

    @Test
    void getEntry_returnsEmptyDataWhenMongoDetailDoesNotExistYet() {
        gameAndCategoryExist();
        when(entryRepository.findByCategoryIdAndSlug(CATEGORY_ID, "bloodbath")).thenReturn(Optional.of(
                new Entry(weapons, "bloodbath", "Bloodbath", (short) 5, null)));
        when(entryDetailRepository.findByGameAndCategoryAndSlug(GAME, CATEGORY, "bloodbath"))
                .thenReturn(Optional.empty());

        EntryDetailDto entry = entryService.getEntry(GAME, CATEGORY, "bloodbath");

        // La fiche est renvoyée, avec un contenu vide (et pas une erreur 404)
        assertThat(entry.name()).isEqualTo("Bloodbath");
        assertThat(entry.data()).isEmpty();
    }

    @Test
    void getEntry_throwsNotFoundWhenEntryDoesNotExistInThisCategory() {
        gameAndCategoryExist();
        when(entryRepository.findByCategoryIdAndSlug(CATEGORY_ID, "unknown")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> entryService.getEntry(GAME, CATEGORY, "unknown"))
                .isInstanceOf(NotFoundException.class)
                .hasMessage("Entry 'unknown' not found in category 'weapons'");
        // La fiche n'existe pas : inutile d'interroger MongoDB
        verifyNoInteractions(entryDetailRepository);
    }

    @Test
    void getEntry_throwsNotFoundWhenGameDoesNotExist() {
        when(gameRepository.existsBySlug("unknown")).thenReturn(false);

        assertThatThrownBy(() -> entryService.getEntry("unknown", CATEGORY, "bloodbath"))
                .isInstanceOf(NotFoundException.class)
                .hasMessage("Game 'unknown' not found");
    }

    // ----- getLatestEntry -----

    @Test
    void getLatestEntry_returnsTheMostRecentEntryWithItsMongoData() {
        when(categoryRepository.findByGameSlugAndSlug(GAME, CATEGORY)).thenReturn(Optional.of(weapons));
        when(entryRepository.findFirstByCategoryIdAndReleaseDateIsNotNullOrderByReleaseDateDescIdDesc(CATEGORY_ID))
                .thenReturn(Optional.of(new Entry(weapons, "bloodbath", "Bloodbath", (short) 5, null)));
        when(entryDetailRepository.findByGameAndCategoryAndSlug(GAME, CATEGORY, "bloodbath")).thenReturn(Optional.of(
                new EntryDetail(GAME, CATEGORY, "bloodbath", Map.of("identity", "saviour"))));

        assertThat(entryService.getLatestEntry(GAME, CATEGORY))
                .hasValueSatisfying(entry -> {
                    assertThat(entry.slug()).isEqualTo("bloodbath");
                    assertThat(entry.data()).containsEntry("identity", "saviour");
                });
    }

    @Test
    void getLatestEntry_isEmptyWhenNoEntryHasAReleaseDate() {
        when(categoryRepository.findByGameSlugAndSlug(GAME, CATEGORY)).thenReturn(Optional.of(weapons));
        when(entryRepository.findFirstByCategoryIdAndReleaseDateIsNotNullOrderByReleaseDateDescIdDesc(CATEGORY_ID))
                .thenReturn(Optional.empty());

        assertThat(entryService.getLatestEntry(GAME, CATEGORY)).isEmpty();
        verifyNoInteractions(entryDetailRepository);
    }

    @Test
    void getLatestEntry_isEmptyWhenTheCategoryDoesNotExist() {
        // Un jeu sans catégorie "characters" : pas d'erreur, simplement pas de bloc
        when(categoryRepository.findByGameSlugAndSlug(GAME, "characters")).thenReturn(Optional.empty());

        assertThat(entryService.getLatestEntry(GAME, "characters")).isEmpty();
        verifyNoInteractions(entryRepository);
    }
}
