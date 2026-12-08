package me.gamebase.model;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

// Un jeu. Les contraintes sont dans les migrations, Hibernate vérifie juste la correspondance (validate).
@Entity
@Table(name = "games")
public class Game {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // utilisé dans l'URL, ne change jamais
    private String slug;
    private String name;
    // facultative
    private String description;
    // chemins des images, facultatifs
    private String logo;
    private String banner;
    // bandeau en haut des fiches ("Data based on the closed beta test...")
    private String notice;
    // sous le logo, sur l'accueil
    private String tagline;
    // jeu annoncé, sans données pour l'instant
    private boolean comingSoon = false;

    // Pour JPA
    protected Game() {
    }

    public Game(String slug, String name, String description, String logo, String banner) {
        this.slug = slug;
        this.name = name;
        this.description = description;
        this.logo = logo;
        this.banner = banner;
    }

    public Long getId() {
        return id;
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

    public String getLogo() {
        return logo;
    }

    public String getBanner() {
        return banner;
    }

    public String getNotice() {
        return notice;
    }

    public String getTagline() {
        return tagline;
    }

    public boolean isComingSoon() {
        return comingSoon;
    }

    public void setName(String name) {
        this.name = name;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public void setLogo(String logo) {
        this.logo = logo;
    }

    public void setBanner(String banner) {
        this.banner = banner;
    }

    public void setNotice(String notice) {
        this.notice = notice;
    }

    public void setTagline(String tagline) {
        this.tagline = tagline;
    }

    public void setComingSoon(boolean comingSoon) {
        this.comingSoon = comingSoon;
    }
}
