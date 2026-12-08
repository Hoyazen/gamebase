package me.gamebase.model;

import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

// Une catégorie d'un jeu (characters, weapons…).
@Entity
@Table(name = "categories")
public class Category {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // LAZY : le jeu n'est chargé que si on appelle getGame()
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "game_id")
    private Game game;

    // identifiant fixe, pas de setter
    private String slug;
    private String name;
    // facultatifs
    private String description;
    private String image;
    // tri par position puis par id
    private int position;
    // intro : phrase sous le titre. itemName : nom d'une fiche au singulier ("weapon").
    private String intro;
    private String itemName;
    // cardStyle : 'card', 'contain' ou 'tile'. hasDetails : false si les cartes ne sont pas des liens.
    // Mêmes valeurs par défaut que la base.
    private String cardStyle = "card";
    private boolean hasDetails = true;

    protected Category() {
    }

    public Category(Game game, String slug, String name, String description, String image, int position) {
        this.game = game;
        this.slug = slug;
        this.name = name;
        this.description = description;
        this.image = image;
        this.position = position;
    }

    public Long getId() {
        return id;
    }

    public Game getGame() {
        return game;
    }

    public String getSlug() {
        return slug;
    }

    public String getName() {
        return name;
    }

    public String getDescription() {
        return description;
    }

    public String getImage() {
        return image;
    }

    public int getPosition() {
        return position;
    }

    public String getIntro() {
        return intro;
    }

    public String getItemName() {
        return itemName;
    }

    public String getCardStyle() {
        return cardStyle;
    }

    public boolean isHasDetails() {
        return hasDetails;
    }

    public void setName(String name) {
        this.name = name;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public void setImage(String image) {
        this.image = image;
    }

    public void setPosition(int position) {
        this.position = position;
    }

    public void setIntro(String intro) {
        this.intro = intro;
    }

    public void setItemName(String itemName) {
        this.itemName = itemName;
    }

    public void setCardStyle(String cardStyle) {
        this.cardStyle = cardStyle;
    }

    public void setHasDetails(boolean hasDetails) {
        this.hasDetails = hasDetails;
    }
}
