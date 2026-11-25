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

// Règles métier sur les tier lists : lecture de la tier list d'un jeu.
@Service
@Transactional(readOnly = true)
public class TierListService {

    private final GameRepository gameRepository;
    private final TierListRepository tierListRepository;
    private final TierListTierRepository tierListTierRepository;
    private final TierListItemRepository tierListItemRepository;
    // Pour les attributs des cartes (image card des personnages), calculés comme dans les listes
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

    // La tier list d'un jeu (la plus récente s'il en a plusieurs), tiers du meilleur au moins bon.
    // 404 si le jeu n'existe pas, s'il est « Coming soon », ou s'il n'a pas de tier list.
    public TierListDto getTierList(String gameSlug) {
        // Même règle que la page du jeu (GameService.getGame) : un jeu « Coming soon » n'a pas de page
        Game game = gameRepository.findBySlug(gameSlug)
                .filter(found -> !found.isComingSoon())
                .orElseThrow(() -> new NotFoundException("Game '" + gameSlug + "' not found"));

        TierList tierList = tierListRepository.findFirstByGameIdOrderByUpdatedAtDescIdDesc(game.getId())
                .orElseThrow(() -> new NotFoundException("Game '" + gameSlug + "' has no tier list"));

        // Les libellés des tiers, rangés par tier. EnumMap : une Map dont les clés sont les valeurs d'un enum.
        Map<Tier, TierListTier> definitions = new EnumMap<>(Tier.class);
        for (TierListTier definition : tierListTierRepository.findByTierListId(tierList.getId())) {
            definitions.put(definition.getTier(), definition);
        }

        // Les fiches, rangées par tier. Elles arrivent triées par position : chaque liste garde cet ordre.
        Map<Tier, List<TierEntryDto>> entriesByTier = new EnumMap<>(Tier.class);
        // Les attributs MongoDB, une requête par catégorie (pas une par fiche), gardés ici
        // pour ne pas relire la même catégorie : { "characters" -> { "cinderella" -> {...} } }
        Map<String, Map<String, Map<String, Object>>> attributesByCategory = new HashMap<>();

        for (TierListItem item : tierListItemRepository.findByTierListIdOrderByPositionAscIdAsc(tierList.getId())) {
            Entry entry = item.getEntry();
            String categorySlug = entry.getCategory().getSlug();
            // computeIfAbsent : appelle MongoDB seulement la première fois qu'on rencontre cette catégorie
            Map<String, Map<String, Object>> attributesBySlug = attributesByCategory.computeIfAbsent(
                    categorySlug, slug -> entryService.getListAttributes(gameSlug, slug));

            entriesByTier.computeIfAbsent(item.getTier(), tier -> new ArrayList<>())
                    .add(TierEntryDto.from(entry, attributesBySlug.getOrDefault(entry.getSlug(), Map.of())));
        }

        // Tier.values() : SSS, S, A, B, C, D, dans l'ordre de l'enum.
        // Un tier est affiché s'il est décrit ou s'il contient au moins une fiche :
        // - décrit mais vide : il apparaît quand même, pour que l'échelle reste complète ;
        // - des fiches mais pas de libellé : elles ne disparaissent pas, le libellé vaut null.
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
