package me.gamebase.service;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import me.gamebase.dto.ConsistencyReportDto;
import me.gamebase.dto.EntryKeyDto;
import me.gamebase.repository.EntryDetailRepository;
import me.gamebase.repository.EntryRepository;

// Contrôle de cohérence entre PostgreSQL (entries) et MongoDB (entry_details), pour l'admin (4e).
//
// Les deux bases n'ont pas de transaction commune (plan-etape-4.md, partie 2). L'ordre des écritures
// et la compensation laissent au pire un document MongoDB orphelin, mais une compensation qui échoue
// à son tour (MongoDB injoignable à ce moment-là) peut laisser les bases en désaccord.
// Ce contrôle les compare et liste les différences, pour les corriger à la main (docs/admin.md).
// Il ne corrige rien lui-même : supprimer des données doit rester une décision de l'admin.
@Service
public class ConsistencyService {

    private static final Logger log = LoggerFactory.getLogger(ConsistencyService.class);

    private final EntryRepository entryRepository;
    private final EntryDetailRepository entryDetailRepository;

    public ConsistencyService(EntryRepository entryRepository, EntryDetailRepository entryDetailRepository) {
        this.entryRepository = entryRepository;
        this.entryDetailRepository = entryDetailRepository;
    }

    @Transactional(readOnly = true)
    public ConsistencyReportDto check() {
        // Les clés des deux côtés, triées par jeu, catégorie, slug (les requêtes trient déjà)
        List<EntryKeyDto> entries = entryRepository.findAllKeys();
        List<EntryKeyDto> documents = entryDetailRepository.findAllKeys().stream()
                .map(detail -> new EntryKeyDto(detail.getGame(), detail.getCategory(), detail.getSlug()))
                .toList();

        // Des Set pour chercher « est-ce que cette clé existe de l'autre côté ? » sans reparcourir
        // toute la liste à chaque fois. Le record compare ses trois champs : un slug identique
        // dans une autre catégorie n'est pas la même fiche.
        Set<EntryKeyDto> entryKeys = new HashSet<>(entries);
        Set<EntryKeyDto> documentKeys = new HashSet<>(documents);

        List<EntryKeyDto> orphanDocuments = documents.stream()
                .filter(key -> !entryKeys.contains(key))
                .toList();
        List<EntryKeyDto> entriesWithoutDocument = entries.stream()
                .filter(key -> !documentKeys.contains(key))
                .toList();

        // Seulement le nombre dans les logs, jamais les slugs : un document créé à la main dans MongoDB
        // peut contenir n'importe quel texte (retour à la ligne compris), qui fabriquerait de fausses
        // lignes de log (CWE-117).
        if (!orphanDocuments.isEmpty()) {
            log.warn("Consistency check: {} MongoDB document(s) without a PostgreSQL entry", orphanDocuments.size());
        }
        return new ConsistencyReportDto(entries.size(), documents.size(), orphanDocuments, entriesWithoutDocument);
    }
}
