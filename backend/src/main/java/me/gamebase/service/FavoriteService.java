package me.gamebase.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import me.gamebase.dto.FavoriteDto;
import me.gamebase.model.Entry;
import me.gamebase.model.Favorite;
import me.gamebase.model.FavoriteId;
import me.gamebase.repository.FavoriteRepository;

// Favoris. userId vient toujours du token, jamais de l'URL (protection IDOR).
@Service
public class FavoriteService {

    private final FavoriteRepository favoriteRepository;
    private final EntryService entryService;

    public FavoriteService(FavoriteRepository favoriteRepository, EntryService entryService) {
        this.favoriteRepository = favoriteRepository;
        this.entryService = entryService;
    }

    // Une seule requête pour tous les favoris
    @Transactional(readOnly = true)
    public List<FavoriteDto> getFavorites(long userId) {
        return favoriteRepository.findAllWithEntries(userId).stream()
                .map(FavoriteDto::from)
                .toList();
    }

    // 404 si la fiche n'existe pas
    @Transactional(readOnly = true)
    public boolean isFavorite(long userId, String gameSlug, String categorySlug, String slug) {
        Entry entry = entryService.findEntry(gameSlug, categorySlug, slug);
        return favoriteRepository.existsById(new FavoriteId(userId, entry.getId()));
    }

    // Idempotent, comme PUT : rien ne change si le favori existe déjà
    @Transactional
    public void addFavorite(long userId, String gameSlug, String categorySlug, String slug) {
        Entry entry = entryService.findEntry(gameSlug, categorySlug, slug);
        if (!favoriteRepository.existsById(new FavoriteId(userId, entry.getId()))) {
            favoriteRepository.save(new Favorite(userId, entry));
        }
    }

    // Idempotent, comme DELETE
    @Transactional
    public void removeFavorite(long userId, String gameSlug, String categorySlug, String slug) {
        Entry entry = entryService.findEntry(gameSlug, categorySlug, slug);
        favoriteRepository.deleteById(new FavoriteId(userId, entry.getId()));
    }
}
