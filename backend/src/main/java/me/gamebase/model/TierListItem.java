package me.gamebase.model;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

// Une fiche placée dans un tier (ex. Cinderella en SSS, position 0).
@Entity
@Table(name = "tier_list_items")
public class TierListItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "tier_list_id")
    private TierList tierList;

    // n'importe quelle catégorie peut être classée
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "entry_id")
    private Entry entry;

    @Enumerated(EnumType.STRING)
    private Tier tier;
    // 0 = première carte du tier
    private int position;

    protected TierListItem() {
    }

    public TierListItem(TierList tierList, Entry entry, Tier tier, int position) {
        this.tierList = tierList;
        this.entry = entry;
        this.tier = tier;
        this.position = position;
    }

    public Long getId() {
        return id;
    }

    public TierList getTierList() {
        return tierList;
    }

    public Entry getEntry() {
        return entry;
    }

    public Tier getTier() {
        return tier;
    }

    public int getPosition() {
        return position;
    }
}
