package me.gamebase.model;

import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

// Un groupe de filtres de la page de liste (par exemple "Element").
@Entity
@Table(name = "category_filters")
public class CategoryFilter {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "category_id")
    private Category category;

    // nom du champ dans data ("element")
    private String attribute;
    // titre du groupe
    private String label;
    // dossier des icônes, null pour des boutons texte
    private String iconFolder;
    private int position;

    protected CategoryFilter() {
    }

    public CategoryFilter(Category category, String attribute, String label, String iconFolder, int position) {
        this.category = category;
        this.attribute = attribute;
        this.label = label;
        this.iconFolder = iconFolder;
        this.position = position;
    }

    public Long getId() {
        return id;
    }

    public Category getCategory() {
        return category;
    }

    public String getAttribute() {
        return attribute;
    }

    public String getLabel() {
        return label;
    }

    public String getIconFolder() {
        return iconFolder;
    }

    public int getPosition() {
        return position;
    }

    public void setLabel(String label) {
        this.label = label;
    }

    public void setIconFolder(String iconFolder) {
        this.iconFolder = iconFolder;
    }

    public void setPosition(int position) {
        this.position = position;
    }
}
