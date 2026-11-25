package me.gamebase.model;

import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

// Une catégorie d'un jeu (characters, weapons, artefacts, ...). Table "categories".
@Entity
@Table(name = "categories")
public class Category {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Plusieurs catégories pour un même jeu.
    // LAZY : le jeu n'est chargé depuis la base que si on appelle getGame(), pas à chaque fois.
    // optional = false : une catégorie a toujours un jeu (game_id NOT NULL dans V1).
    // La relation ne va que dans ce sens : Game n'a pas de liste de catégories,
    // ce qui reste simple et évite de charger des listes inutiles.
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "game_id")
    private Game game;

    // Le jeu et le slug identifient la catégorie : pas de setter, ils ne changent jamais
    private String slug;
    private String name;
    // Ajoutés par V2 pour les tuiles de la page du jeu, facultatifs
    private String description;
    private String image;
    // Ordre d'affichage (V2) : les catégories sont triées par position, puis par id
    private int position;
    // Textes de la page de liste (V4), facultatifs : réglés avec les setters.
    // intro : la phrase sous le titre. itemName : le nom d'une fiche au singulier ("weapon").
    private String intro;
    private String itemName;
    // Réglages d'affichage de la page de liste (V6).
    // cardStyle : forme des cartes, 'card', 'contain' ou 'tile' (vérifié par une contrainte CHECK).
    // hasDetails : false si les fiches n'ont pas de page détaillée (les cartes ne sont pas des liens).
    // Valeurs par défaut identiques à celles de la base, pour une catégorie créée en Java.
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

    // Setters : utilisés pour mettre à jour une catégorie existante (jeu d'essai, plus tard l'admin)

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
