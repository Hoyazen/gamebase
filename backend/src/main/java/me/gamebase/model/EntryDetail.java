package me.gamebase.model;

import java.util.Map;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.CompoundIndexes;
import org.springframework.data.mongodb.core.mapping.Document;

// Détail d'une fiche, stocké dans MongoDB (collection "entry_details").
// Le contenu change selon le jeu et la catégorie (une arme n'a pas les mêmes champs qu'un personnage) :
// c'est pour ça qu'il est dans une base NoSQL, sans schéma fixe.
//
// Lien avec PostgreSQL : game = games.slug, category = categories.slug, slug = entries.slug.
// Un slug n'est unique que dans sa catégorie, donc il faut les trois champs pour retrouver une fiche.
@Document(collection = "entry_details")
// Index unique sur les trois champs : MongoDB refuse deux détails pour la même fiche.
// Il est créé au démarrage grâce à spring.data.mongodb.auto-index-creation=true.
// Le nom suit la même convention que les contraintes PostgreSQL (uq_<collection>_<champs>).
@CompoundIndexes({
    @CompoundIndex(name = "uq_entry_details_game_category_slug",
                   def = "{ 'game': 1, 'category': 1, 'slug': 1 }",
                   unique = true)
})
public class EntryDetail {

    // Identifiant technique généré par MongoDB (_id)
    @Id
    private String id;

    private String game;
    private String category;
    private String slug;

    // Contenu libre : stats, effets, textes traduits ({ "name": { "en": "..." } }), ...
    // Une Map accepte n'importe quelle forme, sans avoir à créer une classe par type de fiche.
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

    // Utilisé pour mettre à jour le contenu d'un détail existant (jeu d'essai, plus tard l'admin)
    public void setData(Map<String, Object> data) {
        this.data = data;
    }
}
