package me.gamebase.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import me.gamebase.dto.FavoriteDto;
import me.gamebase.model.Category;
import me.gamebase.model.Entry;
import me.gamebase.model.Favorite;
import me.gamebase.model.FavoriteId;
import me.gamebase.model.Game;
import me.gamebase.repository.FavoriteRepository;

// Tests unitaires des favoris, sans base : le repository et EntryService sont simulés.
@ExtendWith(MockitoExtension.class)
class FavoriteServiceTest {

    private static final long USER_ID = 42L;

    @Mock
    private FavoriteRepository favoriteRepository;
    @Mock
    private EntryService entryService;

    private FavoriteService favoriteService;
    private Entry bloodbath;

    @BeforeEach
    void setUp() {
        favoriteService = new FavoriteService(favoriteRepository, entryService);

        Game game = new Game("silver-palace", "Silver Palace", null, null, null);
        Category weapons = new Category(game, "weapons", "Weapons", null, null, 1);
        bloodbath = new Entry(weapons, "bloodbath", "The Bloodbath Mystery", (short) 5, "/images/bloodbath.webp");
        // L'id est normalement donné par la base
        ReflectionTestUtils.setField(bloodbath, "id", 7L);
    }

    @Test
    void ajouteUnFavoriAvecLIdDuTokenEtLaFiche() {
        when(entryService.findEntry("silver-palace", "weapons", "bloodbath")).thenReturn(bloodbath);

        favoriteService.addFavorite(USER_ID, "silver-palace", "weapons", "bloodbath");

        ArgumentCaptor<Favorite> saved = ArgumentCaptor.forClass(Favorite.class);
        verify(favoriteRepository).save(saved.capture());
        assertThat(saved.getValue().getId()).isEqualTo(new FavoriteId(USER_ID, 7L));
        assertThat(saved.getValue().getCreatedAt()).isNotNull();
    }

    @Test
    void ajouterDeuxFoisNeCreeQuUnSeulFavori() {
        when(entryService.findEntry("silver-palace", "weapons", "bloodbath")).thenReturn(bloodbath);
        when(favoriteRepository.existsById(new FavoriteId(USER_ID, 7L))).thenReturn(true);

        favoriteService.addFavorite(USER_ID, "silver-palace", "weapons", "bloodbath");

        verify(favoriteRepository, never()).save(any());
    }

    @Test
    void retireLeFavoriDeLUtilisateur() {
        when(entryService.findEntry("silver-palace", "weapons", "bloodbath")).thenReturn(bloodbath);

        favoriteService.removeFavorite(USER_ID, "silver-palace", "weapons", "bloodbath");

        verify(favoriteRepository).deleteById(new FavoriteId(USER_ID, 7L));
    }

    @Test
    void ditSiUneFicheEstEnFavori() {
        when(entryService.findEntry("silver-palace", "weapons", "bloodbath")).thenReturn(bloodbath);
        when(favoriteRepository.existsById(new FavoriteId(USER_ID, 7L))).thenReturn(true);

        assertThat(favoriteService.isFavorite(USER_ID, "silver-palace", "weapons", "bloodbath")).isTrue();
        // Un autre utilisateur : sa propre clé, donc pas ce favori
        assertThat(favoriteService.isFavorite(99L, "silver-palace", "weapons", "bloodbath")).isFalse();
    }

    @Test
    void ficheInconnueDonneUne404SansRienEnregistrer() {
        when(entryService.findEntry("silver-palace", "weapons", "unknown"))
                .thenThrow(new NotFoundException("Entry 'unknown' not found in category 'weapons'"));

        assertThatThrownBy(() -> favoriteService.addFavorite(USER_ID, "silver-palace", "weapons", "unknown"))
                .isInstanceOf(NotFoundException.class);
        verify(favoriteRepository, never()).save(any());
    }

    @Test
    void laListeVientDUneSeuleRequeteEtContientDeQuoiAfficherLaCarte() {
        when(favoriteRepository.findAllWithEntries(USER_ID)).thenReturn(List.of(new Favorite(USER_ID, bloodbath)));

        List<FavoriteDto> favorites = favoriteService.getFavorites(USER_ID);

        assertThat(favorites).containsExactly(new FavoriteDto("silver-palace", "Silver Palace", "weapons", "Weapons",
                true, "bloodbath", "The Bloodbath Mystery", null, (short) 5, "/images/bloodbath.webp"));
        // Une seule requête pour toute la liste (pas une par favori)
        verify(favoriteRepository).findAllWithEntries(USER_ID);
    }
}
