package me.gamebase.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import me.gamebase.dto.FavoriteDto;
import me.gamebase.model.Entry;
import me.gamebase.model.Favorite;
import me.gamebase.model.FavoriteId;
import me.gamebase.repository.FavoriteRepository;

// Règles métier des favoris.
// userId vient TOUJOURS du token de la requête (le controller le lit), jamais de l'URL ni du corps :
// il est impossible de lire ou de modifier les favoris de quelqu'un d'autre (faille IDOR).
@Service
public class FavoriteService {

    private final FavoriteRepository favoriteRepository;
    private final EntryService entryService;

    public FavoriteService(FavoriteRepository favoriteRepository, EntryService entryService) {
        this.favoriteRepository = favoriteRepository;
        this.entryService = entryService;
    }

    // Tous les favoris de l'utilisateur, en une seule requête (voir FavoriteRepository)
    @Transactional(readOnly = true)
    public List<FavoriteDto> getFavorites(long userId) {
        return favoriteRepository.findAllWithEntries(userId).stream()
                .map(FavoriteDto::from)
                .toList();
    }

    // La fiche est-elle en favori ? 404 si la fiche n'existe pas
    @Transactional(readOnly = true)
    public boolean isFavorite(long userId, String gameSlug, String categorySlug, String slug) {
        Entry entry = entryService.findEntry(gameSlug, categorySlug, slug);
        return favoriteRepository.existsById(new FavoriteId(userId, entry.getId()));
    }

    // Ajoute un favori. Rien ne change s'il existe déjà : l'appeler deux fois donne le même résultat
    // (opération « idempotente », comme le veut la méthode HTTP PUT).
    @Transactional
    public void addFavorite(long userId, String gameSlug, String categorySlug, String slug) {
        Entry entry = entryService.findEntry(gameSlug, categorySlug, slug);
        if (!favoriteRepository.existsById(new FavoriteId(userId, entry.getId()))) {
            favoriteRepository.save(new Favorite(userId, entry));
        }
    }

    // Retire un favori. Rien ne se passe s'il n'existait pas (idempotent, comme DELETE).
    @Transactional
    public void removeFavorite(long userId, String gameSlug, String categorySlug, String slug) {
        Entry entry = entryService.findEntry(gameSlug, categorySlug, slug);
        favoriteRepository.deleteById(new FavoriteId(userId, entry.getId()));
    }
}
