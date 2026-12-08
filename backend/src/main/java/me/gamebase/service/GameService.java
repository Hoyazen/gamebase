package me.gamebase.service;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import me.gamebase.dto.CategoryDto;
import me.gamebase.dto.CategoryFilterDto;
import me.gamebase.dto.EntryDetailDto;
import me.gamebase.dto.GameDetailDto;
import me.gamebase.dto.GameDto;
import me.gamebase.model.Game;
import me.gamebase.repository.CategoryFilterRepository;
import me.gamebase.repository.CategoryRepository;
import me.gamebase.repository.GameRepository;
import me.gamebase.repository.TierListRepository;

// Lecture des jeux. open-in-view=false : les DTO sont construits ici, dans la transaction.
@Service
@Transactional(readOnly = true)
public class GameService {

    // Catégorie du bloc "Latest character"
    static final String LATEST_CHARACTER_CATEGORY = "characters";

    private final GameRepository gameRepository;
    private final CategoryRepository categoryRepository;
    private final CategoryFilterRepository categoryFilterRepository;
    private final TierListRepository tierListRepository;
    private final EntryService entryService;

    public GameService(GameRepository gameRepository, CategoryRepository categoryRepository,
                       CategoryFilterRepository categoryFilterRepository, TierListRepository tierListRepository,
                       EntryService entryService) {
        this.gameRepository = gameRepository;
        this.categoryRepository = categoryRepository;
        this.categoryFilterRepository = categoryFilterRepository;
        this.tierListRepository = tierListRepository;
        this.entryService = entryService;
    }

    // Jeux disponibles d'abord, puis à venir, triés par nom
    public List<GameDto> getAllGames() {
        return gameRepository.findAllByOrderByComingSoonAscNameAsc().stream()
                .map(GameDto::from)
                .toList();
    }

    public GameDetailDto getGame(String gameSlug) {
        Game game = gameRepository.findBySlug(gameSlug)
                // Un jeu « Coming soon » n'a pas de page : 404 comme un jeu inconnu
                .filter(found -> !found.isComingSoon())
                .orElseThrow(() -> new NotFoundException("Game '" + gameSlug + "' not found"));

        // Tous les filtres du jeu en une requête, groupés par catégorie (l'ordre est conservé)
        Map<Long, List<CategoryFilterDto>> filtersByCategory = categoryFilterRepository
                .findByCategoryGameIdOrderByPositionAscIdAsc(game.getId()).stream()
                .collect(Collectors.groupingBy(filter -> filter.getCategory().getId(),
                        Collectors.mapping(CategoryFilterDto::from, Collectors.toList())));

        List<CategoryDto> categories = categoryRepository.findByGameIdOrderByPositionAscIdAsc(game.getId()).stream()
                .map(category -> CategoryDto.from(category,
                        filtersByCategory.getOrDefault(category.getId(), List.of())))
                .toList();

        // null : pas de bloc "Latest character"
        EntryDetailDto latestCharacter = entryService
                .getLatestEntry(gameSlug, LATEST_CHARACTER_CATEGORY)
                .orElse(null);

        // Le lien « Tier list » n'apparaît que si le jeu en a une
        boolean hasTierList = tierListRepository.existsByGameId(game.getId());

        return GameDetailDto.from(game, categories, latestCharacter, hasTierList);
    }
}
