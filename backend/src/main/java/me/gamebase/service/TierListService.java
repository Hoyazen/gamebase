package me.gamebase.service;

import java.util.ArrayList;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import me.gamebase.dto.TierDto;
import me.gamebase.dto.TierEntryDto;
import me.gamebase.dto.TierListDto;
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

@Service
@Transactional(readOnly = true)
public class TierListService {

    private final GameRepository gameRepository;
    private final TierListRepository tierListRepository;
    private final TierListTierRepository tierListTierRepository;
    private final TierListItemRepository tierListItemRepository;
    // attributs des cartes, comme dans les listes
    private final EntryService entryService;

    public TierListService(GameRepository gameRepository,
                           TierListRepository tierListRepository,
                           TierListTierRepository tierListTierRepository,
                           TierListItemRepository tierListItemRepository,
                           EntryService entryService) {
        this.gameRepository = gameRepository;
        this.tierListRepository = tierListRepository;
        this.tierListTierRepository = tierListTierRepository;
        this.tierListItemRepository = tierListItemRepository;
        this.entryService = entryService;
    }

    // La tier list la plus récente du jeu, tiers du meilleur au moins bon
    public TierListDto getTierList(String gameSlug) {
        // Même règle que la page du jeu pour « Coming soon »
        Game game = gameRepository.findBySlug(gameSlug)
                .filter(found -> !found.isComingSoon())
                .orElseThrow(() -> new NotFoundException("Game '" + gameSlug + "' not found"));

        TierList tierList = tierListRepository.findFirstByGameIdOrderByUpdatedAtDescIdDesc(game.getId())
                .orElseThrow(() -> new NotFoundException("Game '" + gameSlug + "' has no tier list"));

        Map<Tier, TierListTier> definitions = new EnumMap<>(Tier.class);
        for (TierListTier definition : tierListTierRepository.findByTierListId(tierList.getId())) {
            definitions.put(definition.getTier(), definition);
        }

        // Les fiches arrivent triées par position, l'ordre est gardé
        Map<Tier, List<TierEntryDto>> entriesByTier = new EnumMap<>(Tier.class);
        // Cache des attributs par catégorie, pour ne lire Mongo qu'une fois par catégorie
        Map<String, Map<String, Map<String, Object>>> attributesByCategory = new HashMap<>();

        for (TierListItem item : tierListItemRepository.findByTierListIdOrderByPositionAscIdAsc(tierList.getId())) {
            Entry entry = item.getEntry();
            String categorySlug = entry.getCategory().getSlug();
            Map<String, Map<String, Object>> attributesBySlug = attributesByCategory.computeIfAbsent(
                    categorySlug, slug -> entryService.getListAttributes(gameSlug, slug));

            entriesByTier.computeIfAbsent(item.getTier(), tier -> new ArrayList<>())
                    .add(TierEntryDto.from(entry, attributesBySlug.getOrDefault(entry.getSlug(), Map.of())));
        }

        // Un tier s'affiche s'il est décrit (même vide) ou s'il a des fiches (libellé null si absent)
        List<TierDto> tiers = new ArrayList<>();
        for (Tier tier : Tier.values()) {
            TierListTier definition = definitions.get(tier);
            List<TierEntryDto> entries = entriesByTier.getOrDefault(tier, List.of());
            if (definition == null && entries.isEmpty()) {
                continue;
            }
            tiers.add(new TierDto(tier,
                    definition != null ? definition.getLabel() : null,
                    definition != null ? definition.getDescription() : null,
                    entries));
        }

        return TierListDto.from(tierList, tiers);
    }
}
