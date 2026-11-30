package me.gamebase.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import me.gamebase.dto.EntryKeyDto;
import me.gamebase.model.Entry;

// Accès à la table "entries".
// Le service retrouve d'abord la catégorie (CategoryRepository), puis cherche les fiches
// avec son id : ça permet de renvoyer un message 404 précis (jeu, catégorie ou fiche introuvable).
public interface EntryRepository extends JpaRepository<Entry, Long> {

    // SELECT ... FROM entries WHERE category_id = ? ORDER BY rarity DESC, name ASC
    // Comme la maquette : 5★ d'abord, puis par nom. Les fiches sans rareté vont à la fin
    // grâce au réglage hibernate.order_by.default_null_ordering=last (application.properties).
    List<Entry> findByCategoryIdOrderByRarityDescNameAsc(Long categoryId);

    // SELECT ... FROM entries WHERE category_id = ? AND slug = ?
    // Il faut la catégorie : un slug n'est unique que dans sa catégorie.
    Optional<Entry> findByCategoryIdAndSlug(Long categoryId, String slug);

    // La fiche la plus récente d'une catégorie, parmi celles qui ont une date de sortie :
    // SELECT ... WHERE category_id = ? AND release_date IS NOT NULL
    // ORDER BY release_date DESC, id DESC LIMIT 1
    // (id DESC départage deux fiches sorties le même jour : la dernière créée gagne)
    Optional<Entry> findFirstByCategoryIdAndReleaseDateIsNotNullOrderByReleaseDateDescIdDesc(Long categoryId);

    // Les trois slugs de toutes les fiches, pour le contrôle de cohérence avec MongoDB (admin, 4e).
    // "new EntryKeyDto(...)" : JPQL crée directement le record, sans charger les entités entières
    // (une seule requête avec deux jointures, seulement trois colonnes lues).
    @Query("""
            SELECT new me.gamebase.dto.EntryKeyDto(g.slug, c.slug, e.slug)
            FROM Entry e JOIN e.category c JOIN c.game g
            ORDER BY g.slug, c.slug, e.slug
            """)
    List<EntryKeyDto> findAllKeys();
}
