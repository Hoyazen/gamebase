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

// Règles métier sur les jeux.
// @Service : Spring crée une seule instance de cette classe et la donne aux controllers qui en ont besoin.
// @Transactional(readOnly = true) : chaque méthode lit la base dans une transaction en lecture seule.
// Comme open-in-view=false, c'est ici que les entités doivent être lues et converties en DTO.
@Service
@Transactional(readOnly = true)
public class GameService {

    // Catégorie utilisée pour le bloc "Latest character" de la page jeu
    static final String LATEST_CHARACTER_CATEGORY = "characters";

    private final GameRepository gameRepository;
    private final CategoryRepository categoryRepository;
    private final CategoryFilterRepository categoryFilterRepository;
    private final TierListRepository tierListRepository;
    // Un service peut en utiliser un autre : EntryService sait déjà lire une fiche complète
    private final EntryService entryService;

    // Injection par constructeur : Spring fournit les dépendances.
    // Dans les tests, on peut passer de faux objets (mocks) à la place.
    public GameService(GameRepository gameRepository, CategoryRepository categoryRepository,
                       CategoryFilterRepository categoryFilterRepository, TierListRepository tierListRepository,
                       EntryService entryService) {
        this.gameRepository = gameRepository;
        this.categoryRepository = categoryRepository;
        this.categoryFilterRepository = categoryFilterRepository;
        this.tierListRepository = tierListRepository;
        this.entryService = entryService;
    }

    // Tous les jeux : les jeux disponibles d'abord, puis les jeux à venir, chaque groupe trié par nom
    public List<GameDto> getAllGames() {
        return gameRepository.findAllByOrderByComingSoonAscNameAsc().stream()
                .map(GameDto::from)
                .toList();
    }

    // Un jeu, ses catégories et son personnage le plus récent, pour la page du jeu
    public GameDetailDto getGame(String gameSlug) {
        Game game = gameRepository.findBySlug(gameSlug)
                // Un jeu « Coming soon » n'a pas encore de page : même réponse 404 qu'un jeu inconnu,
                // pour ne jamais afficher une page de jeu vide
                .filter(found -> !found.isComingSoon())
                .orElseThrow(() -> new NotFoundException("Game '" + gameSlug + "' not found"));

        // Les filtres de toutes les catégories du jeu en une seule requête, rangés par id de catégorie.
        // groupingBy crée une Map<id de catégorie, liste de filtres> ; l'ordre de la requête
        // (position puis id) est conservé dans chaque liste.
        Map<Long, List<CategoryFilterDto>> filtersByCategory = categoryFilterRepository
                .findByCategoryGameIdOrderByPositionAscIdAsc(game.getId()).stream()
                .collect(Collectors.groupingBy(filter -> filter.getCategory().getId(),
                        Collectors.mapping(CategoryFilterDto::from, Collectors.toList())));

        List<CategoryDto> categories = categoryRepository.findByGameIdOrderByPositionAscIdAsc(game.getId()).stream()
                // Une catégorie sans filtre reçoit une liste vide, pas null
                .map(category -> CategoryDto.from(category,
                        filtersByCategory.getOrDefault(category.getId(), List.of())))
                .toList();

        // orElse(null) : pas de personnage daté = pas de bloc "Latest character" (null dans le JSON)
        EntryDetailDto latestCharacter = entryService
                .getLatestEntry(gameSlug, LATEST_CHARACTER_CATEGORY)
                .orElse(null);

        // Le lien « Tier list » de la sidebar ne s'affiche que si le jeu en a une
        boolean hasTierList = tierListRepository.existsByGameId(game.getId());

        return GameDetailDto.from(game, categories, latestCharacter, hasTierList);
    }
}
