package me.gamebase.model;

import java.util.Map;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.CompoundIndexes;
import org.springframework.data.mongodb.core.mapping.Document;

// Détail d'une fiche dans MongoDB, de forme libre selon le jeu et la catégorie.
// Retrouvé par les trois slugs (game, category, slug).
@Document(collection = "entry_details")
// Une seule fiche par triplet. Créé au démarrage (auto-index-creation).
@CompoundIndexes({
    @CompoundIndex(name = "uq_entry_details_game_category_slug",
                   def = "{ 'game': 1, 'category': 1, 'slug': 1 }",
                   unique = true)
})
public class EntryDetail {

    @Id
    private String id;

    private String game;
    private String category;
    private String slug;

    // Map : accepte n'importe quelle forme sans classe par type de fiche
    private Map<String, Object> data;

    protected EntryDetail() {
    }

    public EntryDetail(String game, String category, String slug, Map<String, Object> data) {
        this.game = game;
        this.category = category;
        this.slug = slug;
        this.data = data;
    }

    public String getId() {
        return id;
    }

    public String getGame() {
        return game;
    }

    public String getCategory() {
        return category;
    }

    public String getSlug() {
        return slug;
    }

    public Map<String, Object> getData() {
        return data;
    }

    public void setData(Map<String, Object> data) {
        this.data = data;
    }
}
