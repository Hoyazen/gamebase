package me.gamebase.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.verifyNoMoreInteractions;
import static org.mockito.Mockito.when;

import java.time.Instant;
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

import me.gamebase.dto.TierDto;
import me.gamebase.dto.TierEntryDto;
import me.gamebase.dto.TierListDto;
import me.gamebase.model.Category;
import me.gamebase.model.Entry;
import me.gamebase.model.Game;
import me.gamebase.model.Tier;
import me.gamebase.model.TierList;
import me.gamebase.model.TierListItem;
import me.gamebase.model.TierListTier;
import me.gamebase.repository.GameRepository;
import me.gamebase.repository.TierListItemRepository;
import me.gamebase.repository.TierListRepository;
import me.gamebase.repository.TierListTierRepository;

// Test unitaire de TierListService : repositories et EntryService remplacés par des mocks.
@ExtendWith(MockitoExtension.class)
class TierListServiceTest {

    private static final String GAME = "silver-palace";
    private static final Long GAME_ID = 1L;
    private static final Long TIER_LIST_ID = 5L;
    private static final Instant UPDATED_AT = Instant.parse("2026-11-25T00:00:00Z");

    @Mock
    private GameRepository gameRepository;
    @Mock
    private TierListRepository tierListRepository;
    // Sans "when(...)", renvoie une liste vide : aucun tier n'est décrit
    @Mock
    private TierListTierRepository tierListTierRepository;
    // Sans "when(...)", renvoie une liste vide : aucune fiche classée
    @Mock
    private TierListItemRepository tierListItemRepository;
    // Sans "when(...)", getListAttributes renvoie une Map vide : aucune fiche n'a de détail MongoDB
    @Mock
    private EntryService entryService;

    @InjectMocks
    private TierListService tierListService;

    private Game game;
    private TierList tierList;
    private Category characters;

    @BeforeEach
    void setUp() {
        game = new Game(GAME, "Silver Palace", null, null, null);
        ReflectionTestUtils.setField(game, "id", GAME_ID);
        tierList = new TierList(game, "Tier list", UPDATED_AT);
        ReflectionTestUtils.setField(tierList, "id", TIER_LIST_ID);
        characters = new Category(game, "characters", "Characters", null, null, 0);
    }

    // Le jeu existe et a une tier list (utilisé par les tests où ce n'est pas ce qu'on vérifie)
    private void gameHasTheTierList() {
        when(gameRepository.findBySlug(GAME)).thenReturn(Optional.of(game));
        when(tierListRepository.findFirstByGameIdOrderByUpdatedAtDescIdDesc(GAME_ID)).thenReturn(Optional.of(tierList));
    }

    private TierListItem item(Category category, String slug, Tier tier, int position) {
        Entry entry = new Entry(category, slug, slug.toUpperCase(), (short) 5, "/" + slug + ".webp");
        return new TierListItem(tierList, entry, tier, position);
    }

    @Test
    void getTierList_returnsTheTextsOfTheTierList() {
        tierList.setIntro("Every character ranked.");
        tierList.setPatch("CBT2");
        gameHasTheTierList();

        TierListDto result = tierListService.getTierList(GAME);

        assertThat(result.title()).isEqualTo("Tier list");
        assertThat(result.intro()).isEqualTo("Every character ranked.");
        assertThat(result.patch()).isEqualTo("CBT2");
        assertThat(result.updatedAt()).isEqualTo(UPDATED_AT);
        // Ni tier décrit, ni fiche classée : aucun tier à afficher
        assertThat(result.tiers()).isEmpty();
    }

    @Test
    void getTierList_sortsTiersFromBestToWorst_notAlphabetically() {
        gameHasTheTierList();
        // Le repository les renvoie dans le désordre : c'est l'enum Tier qui donne l'ordre
        when(tierListTierRepository.findByTierListId(TIER_LIST_ID)).thenReturn(List.of(
                new TierListTier(tierList, Tier.A, "Strong", "Great performers."),
                new TierListTier(tierList, Tier.SSS, "Top of the meta", "The very best."),
                new TierListTier(tierList, Tier.S, "Excellent", null)));

        List<TierDto> tiers = tierListService.getTierList(GAME).tiers();

        // Ordre alphabétique : A, S, SSS. Ordre attendu : SSS, S, A.
        assertThat(tiers).extracting(TierDto::tier).containsExactly(Tier.SSS, Tier.S, Tier.A);
        assertThat(tiers.get(0).label()).isEqualTo("Top of the meta");
        assertThat(tiers.get(0).description()).isEqualTo("The very best.");
        // Description facultative
        assertThat(tiers.get(1).description()).isNull();
    }

    @Test
    void getTierList_putsEachEntryInItsTier_keepingThePositionOrder() {
        gameHasTheTierList();
        when(tierListTierRepository.findByTierListId(TIER_LIST_ID)).thenReturn(List.of(
                new TierListTier(tierList, Tier.SSS, "Top of the meta", null),
                new TierListTier(tierList, Tier.B, "Solid", null)));
        // Déjà triés par position par le repository : le service garde cet ordre dans chaque tier
        when(tierListItemRepository.findByTierListIdOrderByPositionAscIdAsc(TIER_LIST_ID)).thenReturn(List.of(
                item(characters, "cinderella", Tier.SSS, 0),
                item(characters, "argos", Tier.B, 0),
                item(characters, "alf", Tier.B, 1)));

        List<TierDto> tiers = tierListService.getTierList(GAME).tiers();

        assertThat(tiers.get(0).entries()).extracting(TierEntryDto::slug).containsExactly("cinderella");
        // "argos" avant "alf" : l'ordre de position, pas l'ordre alphabétique
        assertThat(tiers.get(1).entries()).extracting(TierEntryDto::slug).containsExactly("argos", "alf");
    }

    @Test
    void getTierList_givesEachEntryItsCategoryAndAttributes_withOneMongoQueryPerCategory() {
        gameHasTheTierList();
        when(tierListItemRepository.findByTierListIdOrderByPositionAscIdAsc(TIER_LIST_ID)).thenReturn(List.of(
                item(characters, "cinderella", Tier.SSS, 0),
                item(characters, "rex", Tier.A, 0)));
        when(entryService.getListAttributes(GAME, "characters")).thenReturn(Map.of(
                "cinderella", Map.of("images", Map.of("card", "/cinderella_card.webp"))));

        List<TierDto> tiers = tierListService.getTierList(GAME).tiers();

        assertThat(tiers.get(0).entries()).containsExactly(new TierEntryDto("characters", "cinderella", "CINDERELLA",
                null, (short) 5, "/cinderella.webp", Map.of("images", Map.of("card", "/cinderella_card.webp"))));
        // Une fiche sans détail MongoDB a des attributs vides, pas null
        assertThat(tiers.get(1).entries().get(0).attributes()).isEmpty();
        // Deux fiches de la même catégorie : une seule lecture des attributs
        verify(entryService).getListAttributes(GAME, "characters");
        verifyNoMoreInteractions(entryService);
    }

    @Test
    void getTierList_keepsADescribedTierWithoutEntries() {
        gameHasTheTierList();
        when(tierListTierRepository.findByTierListId(TIER_LIST_ID)).thenReturn(List.of(
                new TierListTier(tierList, Tier.D, "Niche", null)));

        List<TierDto> tiers = tierListService.getTierList(GAME).tiers();

        // Le tier D est décrit : il apparaît, avec une liste vide (pas null)
        assertThat(tiers).containsExactly(new TierDto(Tier.D, "Niche", null, List.of()));
    }

    @Test
    void getTierList_keepsEntriesOfATierThatIsNotDescribed() {
        gameHasTheTierList();
        when(tierListItemRepository.findByTierListIdOrderByPositionAscIdAsc(TIER_LIST_ID)).thenReturn(List.of(
                item(characters, "grimm", Tier.C, 0)));

        List<TierDto> tiers = tierListService.getTierList(GAME).tiers();

        // Pas de libellé pour C, mais la fiche ne disparaît pas
        assertThat(tiers).hasSize(1);
        assertThat(tiers.get(0).tier()).isEqualTo(Tier.C);
        assertThat(tiers.get(0).label()).isNull();
        assertThat(tiers.get(0).entries()).extracting(TierEntryDto::slug).containsExactly("grimm");
    }

    @Test
    void getTierList_throwsNotFoundWhenGameDoesNotExist() {
        when(gameRepository.findBySlug("unknown")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> tierListService.getTierList("unknown"))
                .isInstanceOf(NotFoundException.class)
                .hasMessage("Game 'unknown' not found");
        verifyNoInteractions(tierListRepository, tierListTierRepository, tierListItemRepository, entryService);
    }

    @Test
    void getTierList_throwsNotFoundWhenTheGameIsComingSoon() {
        Game soon = new Game("genshin-impact", "Genshin Impact", null, null, null);
        soon.setComingSoon(true);
        when(gameRepository.findBySlug("genshin-impact")).thenReturn(Optional.of(soon));

        // Même réponse que pour la page du jeu : un jeu « Coming soon » n'a pas de page
        assertThatThrownBy(() -> tierListService.getTierList("genshin-impact"))
                .isInstanceOf(NotFoundException.class)
                .hasMessage("Game 'genshin-impact' not found");
        verifyNoInteractions(tierListRepository);
    }

    @Test
    void getTierList_throwsNotFoundWhenTheGameHasNoTierList() {
        when(gameRepository.findBySlug(GAME)).thenReturn(Optional.of(game));
        when(tierListRepository.findFirstByGameIdOrderByUpdatedAtDescIdDesc(GAME_ID)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> tierListService.getTierList(GAME))
                .isInstanceOf(NotFoundException.class)
                .hasMessage("Game 'silver-palace' has no tier list");
    }
}
