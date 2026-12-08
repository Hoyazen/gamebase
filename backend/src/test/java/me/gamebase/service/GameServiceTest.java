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

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import me.gamebase.dto.CategoryDto;
import me.gamebase.dto.CategoryFilterDto;
import me.gamebase.dto.EntryDetailDto;
import me.gamebase.dto.GameDetailDto;
import me.gamebase.dto.GameDto;
import me.gamebase.model.Category;
import me.gamebase.model.CategoryFilter;
import me.gamebase.model.Game;
import me.gamebase.repository.CategoryFilterRepository;
import me.gamebase.repository.CategoryRepository;
import me.gamebase.repository.GameRepository;
import me.gamebase.repository.TierListRepository;

// GameService seul, sans Spring ni base.
@ExtendWith(MockitoExtension.class)
class GameServiceTest {

    @Mock
    private GameRepository gameRepository;
    @Mock
    private CategoryRepository categoryRepository;
    // par défaut : aucun filtre
    @Mock
    private CategoryFilterRepository categoryFilterRepository;
    // par défaut : pas de tier list
    @Mock
    private TierListRepository tierListRepository;
    // par défaut : pas de personnage daté
    @Mock
    private EntryService entryService;

    @InjectMocks
    private GameService gameService;

    // ----- getAllGames -----

    @Test
    void getAllGames_convertsEachGameToDto() {
        Game silverPalace = new Game("silver-palace", "Silver Palace", "A game", "/logo-s.webp", "/banner-s.jpg");
        silverPalace.setTagline("Characters · Guides");
        when(gameRepository.findAllByOrderByComingSoonAscNameAsc()).thenReturn(List.of(
                silverPalace, comingSoon("genshin-impact", "Genshin Impact")));

        List<GameDto> games = gameService.getAllGames();

        // même ordre que le repository
        assertThat(games).containsExactly(
                new GameDto("silver-palace", "Silver Palace", "/logo-s.webp", "/banner-s.jpg",
                        "Characters · Guides", false),
                new GameDto("genshin-impact", "Genshin Impact", null, null, null, true));
    }

    @Test
    void getAllGames_returnsEmptyListWhenThereIsNoGame() {
        when(gameRepository.findAllByOrderByComingSoonAscNameAsc()).thenReturn(List.of());

        assertThat(gameService.getAllGames()).isEmpty();
    }

    // ----- getGame -----

    @Test
    void getGame_returnsTheGameWithItsCategoriesInOrder() {
        Game game = new Game("silver-palace", "Silver Palace", "Guides for Silver Palace.", "/logo.webp", "/banner.jpg");
        game.setNotice("Beta data.");
        // pas de base pour générer l'id
        ReflectionTestUtils.setField(game, "id", 1L);
        when(gameRepository.findBySlug("silver-palace")).thenReturn(Optional.of(game));
        // déjà trié par le repository : l'ordre doit être gardé
        when(categoryRepository.findByGameIdOrderByPositionAscIdAsc(1L)).thenReturn(List.of(
                new Category(game, "characters", "Characters", "Profiles, skills & builds", "/c.webp", 0),
                catalysts(game)));

        GameDetailDto result = gameService.getGame("silver-palace");

        // sans réglages : 'card' et true
        assertThat(result).isEqualTo(new GameDetailDto("silver-palace", "Silver Palace",
                "Guides for Silver Palace.", "/logo.webp", "/banner.jpg", "Beta data.",
                List.of(new CategoryDto("characters", "Characters", "Profiles, skills & builds", "/c.webp",
                                null, null, "card", true, List.of()),
                        new CategoryDto("catalysts", "Catalysts", null, null, null, null, "tile", false, List.of())),
                // pas de tier list
                null, false));
    }

    @Test
    void getGame_hasTierListIsTrueWhenTheGameHasATierList() {
        Game game = new Game("silver-palace", "Silver Palace", null, null, null);
        ReflectionTestUtils.setField(game, "id", 1L);
        when(gameRepository.findBySlug("silver-palace")).thenReturn(Optional.of(game));
        when(tierListRepository.existsByGameId(1L)).thenReturn(true);

        assertThat(gameService.getGame("silver-palace").hasTierList()).isTrue();
    }

    @Test
    void getGame_hasTierListIsFalseWhenTheGameHasNone() {
        Game game = new Game("silver-palace", "Silver Palace", null, null, null);
        ReflectionTestUtils.setField(game, "id", 1L);
        when(gameRepository.findBySlug("silver-palace")).thenReturn(Optional.of(game));
        when(tierListRepository.existsByGameId(1L)).thenReturn(false);

        assertThat(gameService.getGame("silver-palace").hasTierList()).isFalse();
    }

    @Test
    void getGame_includesTheLatestCharacterFromTheCharactersCategory() {
        Game game = new Game("silver-palace", "Silver Palace", null, null, null);
        ReflectionTestUtils.setField(game, "id", 1L);
        when(gameRepository.findBySlug("silver-palace")).thenReturn(Optional.of(game));
        EntryDetailDto cinderella = new EntryDetailDto("silver-palace", "characters", "cinderella",
                "Cinderella", (short) 5, "/cinderella.webp", Map.of("element", "ignis"), null);
        when(entryService.getLatestEntry("silver-palace", "characters")).thenReturn(Optional.of(cinderella));

        assertThat(gameService.getGame("silver-palace").latestCharacter()).isEqualTo(cinderella);
    }

    @Test
    void getGame_hasNoLatestCharacterWhenNoneHasAReleaseDate() {
        Game game = new Game("silver-palace", "Silver Palace", null, null, null);
        ReflectionTestUtils.setField(game, "id", 1L);
        when(gameRepository.findBySlug("silver-palace")).thenReturn(Optional.of(game));
        when(entryService.getLatestEntry("silver-palace", "characters")).thenReturn(Optional.empty());

        assertThat(gameService.getGame("silver-palace").latestCharacter()).isNull();
    }

    @Test
    void getGame_returnsEmptyCategoriesWhenTheGameHasNone() {
        Game game = new Game("genshin-impact", "Genshin Impact", null, null, null);
        ReflectionTestUtils.setField(game, "id", 2L);
        when(gameRepository.findBySlug("genshin-impact")).thenReturn(Optional.of(game));
        when(categoryRepository.findByGameIdOrderByPositionAscIdAsc(2L)).thenReturn(List.of());

        assertThat(gameService.getGame("genshin-impact").categories()).isEmpty();
    }

    @Test
    void getGame_givesEachCategoryItsOwnFiltersInOrder_withOneQuery() {
        Game game = new Game("silver-palace", "Silver Palace", null, null, null);
        ReflectionTestUtils.setField(game, "id", 1L);
        Category characters = new Category(game, "characters", "Characters", null, null, 0);
        ReflectionTestUtils.setField(characters, "id", 10L);
        Category weapons = new Category(game, "weapons", "Weapons", null, null, 1);
        ReflectionTestUtils.setField(weapons, "id", 11L);
        when(gameRepository.findBySlug("silver-palace")).thenReturn(Optional.of(game));
        when(categoryRepository.findByGameIdOrderByPositionAscIdAsc(1L)).thenReturn(List.of(characters, weapons));
        when(categoryFilterRepository.findByCategoryGameIdOrderByPositionAscIdAsc(1L)).thenReturn(List.of(
                new CategoryFilter(characters, "element", "Element", "elements", 0),
                new CategoryFilter(characters, "role", "Role", "roles", 1)));

        List<CategoryDto> categories = gameService.getGame("silver-palace").categories();

        // chaque filtre va à sa catégorie ; sans filtre : liste vide
        assertThat(categories.get(0).filters()).containsExactly(
                new CategoryFilterDto("element", "Element", "elements"),
                new CategoryFilterDto("role", "Role", "roles"));
        assertThat(categories.get(1).filters()).isEmpty();
        // une seule requête pour tout le jeu
        verify(categoryFilterRepository).findByCategoryGameIdOrderByPositionAscIdAsc(1L);
        verifyNoMoreInteractions(categoryFilterRepository);
    }

    @Test
    void getGame_throwsNotFoundWhenGameDoesNotExist() {
        when(gameRepository.findBySlug("unknown")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> gameService.getGame("unknown"))
                .isInstanceOf(NotFoundException.class)
                .hasMessage("Game 'unknown' not found");
        // jeu inconnu : rien d'autre n'est lu
        verifyNoInteractions(categoryRepository, categoryFilterRepository, tierListRepository, entryService);
    }

    @Test
    void getGame_throwsNotFoundWhenTheGameIsComingSoon() {
        when(gameRepository.findBySlug("genshin-impact"))
                .thenReturn(Optional.of(comingSoon("genshin-impact", "Genshin Impact")));

        // existe mais pas encore de page : 404
        assertThatThrownBy(() -> gameService.getGame("genshin-impact"))
                .isInstanceOf(NotFoundException.class)
                .hasMessage("Game 'genshin-impact' not found");
        verifyNoInteractions(categoryRepository, categoryFilterRepository, entryService);
    }

    private static Game comingSoon(String slug, String name) {
        Game game = new Game(slug, name, null, null, null);
        game.setComingSoon(true);
        return game;
    }

    private static Category catalysts(Game game) {
        Category catalysts = new Category(game, "catalysts", "Catalysts", null, null, 1);
        catalysts.setCardStyle("tile");
        catalysts.setHasDetails(false);
        return catalysts;
    }
}
