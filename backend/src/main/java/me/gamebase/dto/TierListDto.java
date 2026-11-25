package me.gamebase.dto;

import java.time.Instant;
import java.util.List;

import me.gamebase.model.TierList;

// Ce que l'API renvoie pour la page Tier list (GET /api/games/{game}/tier-list).
// intro et patch peuvent être null. updatedAt est envoyé en texte ISO 8601 ("2026-11-25T00:00:00Z").
// tiers : du meilleur au moins bon (SSS, S, A, B, C, D).
public record TierListDto(String title, String intro, String patch, Instant updatedAt, List<TierDto> tiers) {

    public static TierListDto from(TierList tierList, List<TierDto> tiers) {
        return new TierListDto(tierList.getTitle(), tierList.getIntro(), tierList.getPatch(),
                tierList.getUpdatedAt(), tiers);
    }
}
