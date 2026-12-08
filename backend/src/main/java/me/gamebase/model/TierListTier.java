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

// Libellé et description d'un tier (ex. SSS = « Top of the meta »).
@Entity
@Table(name = "tier_list_tiers")
public class TierListTier {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "tier_list_id")
    private TierList tierList;

    // Le nom ("SSS") plutôt que le numéro, qui changerait si on réordonne l'enum
    @Enumerated(EnumType.STRING)
    private Tier tier;
    private String label;
    // facultative
    private String description;

    protected TierListTier() {
    }

    public TierListTier(TierList tierList, Tier tier, String label, String description) {
        this.tierList = tierList;
        this.tier = tier;
        this.label = label;
        this.description = description;
    }

    public Long getId() {
        return id;
    }

    public TierList getTierList() {
        return tierList;
    }

    public Tier getTier() {
        return tier;
    }

    public String getLabel() {
        return label;
    }

    public String getDescription() {
        return description;
    }
}
