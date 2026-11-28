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

// Une fiche (une arme, un personnage, ...). Table "entries".
// Les données communes à toutes les fiches sont ici. Le détail propre à chaque jeu
// (stats, effets, ...) est dans MongoDB (voir EntryDetail).
@Entity
@Table(name = "entries")
public class Entry {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Plusieurs fiches dans une même catégorie (même logique que Category -> Game)
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "category_id")
    private Category category;

    // Unique seulement dans sa catégorie : une arme et un personnage peuvent avoir le même slug
    private String slug;
    private String name;
    // Nom court pour les cartes (V4), facultatif : "Bloodbath" pour "The Bloodbath Mystery"
    private String shortName;
    // Short pour correspondre exactement au SMALLINT de la base.
    // Objet (et pas "short") pour accepter null : les catalysts n'ont pas de rareté.
    private Short rarity;
    // Facultatif : le front affiche une image par défaut
    private String image;
    // Date de sortie (V3), facultative : sert au bloc "Latest character" de la page jeu.
    // LocalDate = une date seule, sans heure (type SQL DATE). Hibernate associe releaseDate à release_date.
    // Pas dans le constructeur : elle est facultative, on la règle avec setReleaseDate.
    private LocalDate releaseDate;
    // Dernière modification par l'admin (V11). null = jamais modifiée par l'admin :
    // « Last updated » est caché, et le jeu d'essai peut encore mettre la fiche à jour.
    private Instant updatedAt;
    // Verrou optimiste (V11). @Version : à chaque UPDATE, Hibernate ajoute "WHERE version = ?"
    // et augmente la valeur. Si une autre transaction a modifié la ligne entre-temps, aucune ligne
    // ne correspond et Hibernate lance une exception au lieu d'écraser la modification de l'autre.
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

    // Réglée seulement par le service d'admin (AdminEntryService), avec l'horloge de l'application
    public void setUpdatedAt(Instant updatedAt) {
        this.updatedAt = updatedAt;
    }
    // Pas de setVersion : seul Hibernate change la version

    // Setters : utilisés pour mettre à jour une fiche existante (jeu d'essai, admin).
    // La catégorie et le slug identifient la fiche : ils n'ont pas de setter.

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
