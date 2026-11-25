package me.gamebase.model;

import java.time.Instant;

import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

// Une tier list d'un jeu (table "tier_lists", V1 et V9).
// Ses tiers (libellés) sont dans TierListTier, ses fiches classées dans TierListItem.
@Entity
@Table(name = "tier_lists")
public class TierList {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Plusieurs tier lists possibles pour un jeu (même logique que Category -> Game)
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "game_id")
    private Game game;

    private String title;
    // Phrase sous le titre (V9), facultative
    private String intro;
    // Version du jeu du classement, « CBT2 » (V9), facultative
    private String patch;
    // Date de la dernière mise à jour du classement.
    // Instant = un moment précis, sans fuseau horaire : correspond au TIMESTAMPTZ de la base.
    private Instant updatedAt;

    protected TierList() {
    }

    public TierList(Game game, String title, Instant updatedAt) {
        this.game = game;
        this.title = title;
        this.updatedAt = updatedAt;
    }

    public Long getId() {
        return id;
    }

    public Game getGame() {
        return game;
    }

    public String getTitle() {
        return title;
    }

    public String getIntro() {
        return intro;
    }

    public String getPatch() {
        return patch;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    // Setters : mise à jour d'une tier list existante (jeu d'essai, plus tard l'admin).
    // Le jeu ne change jamais : pas de setter.

    public void setTitle(String title) {
        this.title = title;
    }

    public void setIntro(String intro) {
        this.intro = intro;
    }

    public void setPatch(String patch) {
        this.patch = patch;
    }

    public void setUpdatedAt(Instant updatedAt) {
        this.updatedAt = updatedAt;
    }
}
