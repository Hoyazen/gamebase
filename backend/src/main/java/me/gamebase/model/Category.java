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

    private String slug;
    private String name;

    protected Category() {
    }

    public Category(Game game, String slug, String name) {
        this.game = game;
        this.slug = slug;
        this.name = name;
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
}
