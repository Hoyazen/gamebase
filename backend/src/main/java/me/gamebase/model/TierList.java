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

// Une tier list. Libellés des tiers dans TierListTier, fiches dans TierListItem.
@Entity
@Table(name = "tier_lists")
public class TierList {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "game_id")
    private Game game;

    private String title;
    // facultative
    private String intro;
    // version du jeu ("CBT2"), facultative
    private String patch;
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
