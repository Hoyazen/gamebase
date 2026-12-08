package me.gamebase.dto;

import java.time.Instant;
import java.util.List;

import me.gamebase.model.TierList;

// intro et patch peuvent être null. Tiers du meilleur au moins bon.
public record TierListDto(String title, String intro, String patch, Instant updatedAt, List<TierDto> tiers) {

    public static TierListDto from(TierList tierList, List<TierDto> tiers) {
        return new TierListDto(tierList.getTitle(), tierList.getIntro(), tierList.getPatch(),
                tierList.getUpdatedAt(), tiers);
    }
}
