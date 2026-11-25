package me.gamebase.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import me.gamebase.dto.CategoryDto;
import me.gamebase.dto.EntryDetailDto;
import me.gamebase.dto.GameDetailDto;
import me.gamebase.dto.GameDto;
import me.gamebase.model.Game;
import me.gamebase.repository.CategoryRepository;
import me.gamebase.repository.GameRepository;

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
    // Un service peut en utiliser un autre : EntryService sait déjà lire une fiche complète
    private final EntryService entryService;

    // Injection par constructeur : Spring fournit les dépendances.
    // Dans les tests, on peut passer de faux objets (mocks) à la place.
    public GameService(GameRepository gameRepository, CategoryRepository categoryRepository,
                       EntryService entryService) {
        this.gameRepository = gameRepository;
        this.categoryRepository = categoryRepository;
        this.entryService = entryService;
    }

    // Tous les jeux, triés par nom
    public List<GameDto> getAllGames() {
        return gameRepository.findAllByOrderByNameAsc().stream()
                .map(GameDto::from)
                .toList();
    }

    // Un jeu, ses catégories et son personnage le plus récent, pour la page du jeu
    public GameDetailDto getGame(String gameSlug) {
        Game game = gameRepository.findBySlug(gameSlug)
                .orElseThrow(() -> new NotFoundException("Game '" + gameSlug + "' not found"));

        List<CategoryDto> categories = categoryRepository.findByGameIdOrderByPositionAscIdAsc(game.getId()).stream()
                .map(CategoryDto::from)
                .toList();

        // orElse(null) : pas de personnage daté = pas de bloc "Latest character" (null dans le JSON)
        EntryDetailDto latestCharacter = entryService
                .getLatestEntry(gameSlug, LATEST_CHARACTER_CATEGORY)
                .orElse(null);

        return GameDetailDto.from(game, categories, latestCharacter);
    }
}
