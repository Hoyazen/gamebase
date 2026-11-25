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

// Une fiche placée dans un tier d'une tier list (table "tier_list_items", V1).
// Exemple : Cinderella en SSS, position 0.
@Entity
@Table(name = "tier_list_items")
public class TierListItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "tier_list_id")
    private TierList tierList;

    // La fiche classée. Elle porte sa catégorie : une tier list peut classer n'importe quelle catégorie.
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "entry_id")
    private Entry entry;

    // Le nom du tier en base ("SSS"), comme dans TierListTier
    @Enumerated(EnumType.STRING)
    private Tier tier;
    // Ordre d'affichage dans le tier (0 = la première carte)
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
