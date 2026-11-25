package me.gamebase.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import me.gamebase.dto.GameDto;
import me.gamebase.repository.GameRepository;

// Règles métier sur les jeux.
// @Service : Spring crée une seule instance de cette classe et la donne aux controllers qui en ont besoin.
// @Transactional(readOnly = true) : chaque méthode lit la base dans une transaction en lecture seule.
// Comme open-in-view=false, c'est ici que les entités doivent être lues et converties en DTO.
@Service
@Transactional(readOnly = true)
public class GameService {

    private final GameRepository gameRepository;

    // Injection par constructeur : Spring fournit le repository.
    // Dans les tests, on peut passer un faux repository (mock) à la place.
    public GameService(GameRepository gameRepository) {
        this.gameRepository = gameRepository;
    }

    // Tous les jeux, triés par nom
    public List<GameDto> getAllGames() {
        return gameRepository.findAllByOrderByNameAsc().stream()
                .map(GameDto::from)
                .toList();
    }
}
