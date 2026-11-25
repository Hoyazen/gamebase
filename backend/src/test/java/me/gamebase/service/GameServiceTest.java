package me.gamebase.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import me.gamebase.dto.GameDto;
import me.gamebase.model.Game;
import me.gamebase.repository.GameRepository;

// Test unitaire : on teste GameService seul, sans Spring et sans base de données.
// @ExtendWith(MockitoExtension.class) active Mockito pour cette classe de test.
@ExtendWith(MockitoExtension.class)
class GameServiceTest {

    // @Mock : un faux GameRepository. Il ne fait rien tant qu'on ne lui dit pas quoi répondre.
    @Mock
    private GameRepository gameRepository;

    // @InjectMocks : crée un vrai GameService en lui passant les mocks dans son constructeur
    @InjectMocks
    private GameService gameService;

    @Test
    void getAllGames_convertsEachGameToDto() {
        // Préparation : quand le service demande les jeux, le faux repository renvoie cette liste
        when(gameRepository.findAllByOrderByNameAsc()).thenReturn(List.of(
                new Game("genshin-impact", "Genshin Impact", "/logo-g.svg", null),
                new Game("silver-palace", "Silver Palace", "/logo-s.webp", "/banner-s.jpg")));

        // Action
        List<GameDto> games = gameService.getAllGames();

        // Vérification : les entités ont bien été converties en DTO, dans le même ordre
        assertThat(games).containsExactly(
                new GameDto("genshin-impact", "Genshin Impact", "/logo-g.svg", null),
                new GameDto("silver-palace", "Silver Palace", "/logo-s.webp", "/banner-s.jpg"));
    }

    @Test
    void getAllGames_returnsEmptyListWhenThereIsNoGame() {
        when(gameRepository.findAllByOrderByNameAsc()).thenReturn(List.of());

        assertThat(gameService.getAllGames()).isEmpty();
    }
}
