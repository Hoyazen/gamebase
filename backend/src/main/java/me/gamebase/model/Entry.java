package me.gamebase.model;

import java.time.Instant;
import java.time.LocalDate;

import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.Version;

// Une fiche. Le détail propre à chaque jeu est dans MongoDB (EntryDetail).
@Entity
@Table(name = "entries")
public class Entry {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "category_id")
    private Category category;

    // unique seulement dans sa catégorie
    private String slug;
    private String name;
    // "Bloodbath" pour "The Bloodbath Mystery"
    private String shortName;
    // Short (et pas short) pour accepter null : les catalysts n'ont pas de rareté
    private Short rarity;
    // facultative, le front a une image par défaut
    private String image;
    // sert au bloc "Latest character"
    private LocalDate releaseDate;
    // null = jamais modifiée par l'admin (le jeu d'essai peut encore la mettre à jour)
    private Instant updatedAt;
    // Verrou optimiste : l'UPDATE échoue si quelqu'un a modifié la ligne entre-temps
    @Version
    private int version;

    protected Entry() {
    }

    public Entry(Category category, String slug, String name, Short rarity, String image) {
        this.category = category;
        this.slug = slug;
        this.name = name;
        this.rarity = rarity;
        this.image = image;
    }

    public Long getId() {
        return id;
    }

    public Category getCategory() {
        return category;
    }

    public String getSlug() {
        return slug;
    }

    public String getName() {
        return name;
    }

    public String getShortName() {
        return shortName;
    }

    public Short getRarity() {
        return rarity;
    }

    public String getImage() {
        return image;
    }

    public LocalDate getReleaseDate() {
        return releaseDate;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public int getVersion() {
        return version;
    }

    public void setUpdatedAt(Instant updatedAt) {
        this.updatedAt = updatedAt;
    }
    // pas de setVersion : seul Hibernate la change

    // La catégorie et le slug identifient la fiche : pas de setter.

    public void setName(String name) {
        this.name = name;
    }

    public void setRarity(Short rarity) {
        this.rarity = rarity;
    }

    public void setImage(String image) {
        this.image = image;
    }

    public void setReleaseDate(LocalDate releaseDate) {
        this.releaseDate = releaseDate;
    }

    public void setShortName(String shortName) {
        this.shortName = shortName;
    }
}
