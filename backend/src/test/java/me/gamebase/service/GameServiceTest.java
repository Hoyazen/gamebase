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

// Test unitaire : on teste GameService seul, sans Spring et sans base de données.
// @ExtendWith(MockitoExtension.class) active Mockito pour cette classe de test.
@ExtendWith(MockitoExtension.class)
class GameServiceTest {

    // @Mock : de faux repositories. Ils ne font rien tant qu'on ne leur dit pas quoi répondre.
    @Mock
    private GameRepository gameRepository;
    @Mock
    private CategoryRepository categoryRepository;
    // Sans "when(...)", renvoie une liste vide : aucune catégorie n'a de filtre
    @Mock
    private CategoryFilterRepository categoryFilterRepository;
    // Sans "when(...)", existsByGameId renvoie false : le jeu n'a pas de tier list
    @Mock
    private TierListRepository tierListRepository;
    // Sans "when(...)", un mock renvoie une valeur vide : ici Optional.empty() (pas de personnage daté)
    @Mock
    private EntryService entryService;

    // @InjectMocks : crée un vrai GameService en lui passant les mocks dans son constructeur
    @InjectMocks
    private GameService gameService;

    // ----- getAllGames -----

    @Test
    void getAllGames_convertsEachGameToDto() {
        Game silverPalace = new Game("silver-palace", "Silver Palace", "A game", "/logo-s.webp", "/banner-s.jpg");
        silverPalace.setTagline("Characters · Guides");
        // Préparation : quand le service demande les jeux, le faux repository renvoie cette liste
        when(gameRepository.findAllByOrderByComingSoonAscNameAsc()).thenReturn(List.of(
                silverPalace, comingSoon("genshin-impact", "Genshin Impact")));

        // Action
        List<GameDto> games = gameService.getAllGames();

        // Vérification : les entités ont bien été converties en DTO, dans le même ordre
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
        // Sans base de données, personne ne génère l'id : on le fixe à la main (uniquement dans les tests)
        ReflectionTestUtils.setField(game, "id", 1L);
        when(gameRepository.findBySlug("silver-palace")).thenReturn(Optional.of(game));
        // Le repository renvoie la liste déjà triée : le service doit garder cet ordre
        when(categoryRepository.findByGameIdOrderByPositionAscIdAsc(1L)).thenReturn(List.of(
                new Category(game, "characters", "Characters", "Profiles, skills & builds", "/c.webp", 0),
                catalysts(game)));

        GameDetailDto result = gameService.getGame("silver-palace");

        // Une catégorie sans réglages reçoit les valeurs par défaut ('card' et true)
        assertThat(result).isEqualTo(new GameDetailDto("silver-palace", "Silver Palace",
                "Guides for Silver Palace.", "/logo.webp", "/banner.jpg", "Beta data.",
                List.of(new CategoryDto("characters", "Characters", "Profiles, skills & builds", "/c.webp",
                                null, null, "card", true, List.of()),
                        new CategoryDto("catalysts", "Catalysts", null, null, null, null, "tile", false, List.of())),
                // Sans "when(...)", existsByGameId renvoie false : pas de tier list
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
        // Le service demande bien la catégorie "characters"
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
        // Le repository renvoie les filtres de tout le jeu, déjà triés par position
        when(categoryFilterRepository.findByCategoryGameIdOrderByPositionAscIdAsc(1L)).thenReturn(List.of(
                new CategoryFilter(characters, "element", "Element", "elements", 0),
                new CategoryFilter(characters, "role", "Role", "roles", 1)));

        List<CategoryDto> categories = gameService.getGame("silver-palace").categories();

        // Les filtres vont à leur catégorie, dans l'ordre ; une catégorie sans filtre a une liste vide
        assertThat(categories.get(0).filters()).containsExactly(
                new CategoryFilterDto("element", "Element", "elements"),
                new CategoryFilterDto("role", "Role", "roles"));
        assertThat(categories.get(1).filters()).isEmpty();
        // Une seule requête de filtres pour tout le jeu, pas une par catégorie
        verify(categoryFilterRepository).findByCategoryGameIdOrderByPositionAscIdAsc(1L);
        verifyNoMoreInteractions(categoryFilterRepository);
    }

    @Test
    void getGame_throwsNotFoundWhenGameDoesNotExist() {
        when(gameRepository.findBySlug("unknown")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> gameService.getGame("unknown"))
                .isInstanceOf(NotFoundException.class)
                .hasMessage("Game 'unknown' not found");
        // Le jeu n'existe pas : inutile de chercher ses catégories, son dernier personnage et sa tier list
        verifyNoInteractions(categoryRepository, categoryFilterRepository, tierListRepository, entryService);
    }

    @Test
    void getGame_throwsNotFoundWhenTheGameIsComingSoon() {
        when(gameRepository.findBySlug("genshin-impact"))
                .thenReturn(Optional.of(comingSoon("genshin-impact", "Genshin Impact")));

        // Le jeu existe en base, mais il n'a pas encore de page : même 404 qu'un jeu inconnu
        assertThatThrownBy(() -> gameService.getGame("genshin-impact"))
                .isInstanceOf(NotFoundException.class)
                .hasMessage("Game 'genshin-impact' not found");
        verifyNoInteractions(categoryRepository, categoryFilterRepository, entryService);
    }

    // Un jeu annoncé, sans base de données (carte « Coming soon » de l'accueil)
    private static Game comingSoon(String slug, String name) {
        Game game = new Game(slug, name, null, null, null);
        game.setComingSoon(true);
        return game;
    }

    // Une catégorie avec des réglages d'affichage différents des valeurs par défaut
    private static Category catalysts(Game game) {
        Category catalysts = new Category(game, "catalysts", "Catalysts", null, null, 1);
        catalysts.setCardStyle("tile");
        catalysts.setHasDetails(false);
        return catalysts;
    }
}
