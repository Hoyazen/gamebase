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

// Le libellé et la description d'un tier dans une tier list (table "tier_list_tiers", V9).
// Exemple : SSS = « Top of the meta », « The very best. Defines the current meta… ».
@Entity
@Table(name = "tier_list_tiers")
public class TierListTier {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "tier_list_id")
    private TierList tierList;

    // EnumType.STRING : la base contient le nom du tier ("SSS"), pas son numéro d'ordre (0).
    // Avec un numéro, ajouter un tier au milieu de l'enum décalerait toutes les valeurs déjà en base.
    @Enumerated(EnumType.STRING)
    private Tier tier;
    private String label;
    // Facultative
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
