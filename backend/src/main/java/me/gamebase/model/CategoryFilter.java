package me.gamebase.model;

import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

// Un filtre de la page de liste d'une catégorie (par exemple "Element" pour les personnages).
// Table "category_filters" (V7).
@Entity
@Table(name = "category_filters")
public class CategoryFilter {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Plusieurs filtres pour une même catégorie. Comme Category -> Game, la relation ne va
    // que dans ce sens : Category n'a pas de liste de filtres chargée automatiquement.
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "category_id")
    private Category category;

    // La catégorie et l'attribut identifient le filtre : pas de setter, ils ne changent jamais
    // attribute : le nom du champ dans data ("element")
    private String attribute;
    // label : le titre du groupe ("Element")
    private String label;
    // iconFolder : le dossier des icônes ("elements"), null pour des boutons texte
    private String iconFolder;
    // Ordre des groupes sur la page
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

    // Setters : mise à jour d'un filtre existant (jeu d'essai, plus tard l'admin)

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
