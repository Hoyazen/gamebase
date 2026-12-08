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

// Compare PostgreSQL et MongoDB et liste les écarts. Ne corrige rien : c'est à l'admin de décider.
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
        List<EntryKeyDto> entries = entryRepository.findAllKeys();
        List<EntryKeyDto> documents = entryDetailRepository.findAllKeys().stream()
                .map(detail -> new EntryKeyDto(detail.getGame(), detail.getCategory(), detail.getSlug()))
                .toList();

        // Le record compare les trois champs : même slug dans une autre catégorie = autre fiche
        Set<EntryKeyDto> entryKeys = new HashSet<>(entries);
        Set<EntryKeyDto> documentKeys = new HashSet<>(documents);

        List<EntryKeyDto> orphanDocuments = documents.stream()
                .filter(key -> !entryKeys.contains(key))
                .toList();
        List<EntryKeyDto> entriesWithoutDocument = entries.stream()
                .filter(key -> !documentKeys.contains(key))
                .toList();

        // Juste le nombre : un slug saisi à la main dans Mongo pourrait forger de fausses lignes de log
        if (!orphanDocuments.isEmpty()) {
            log.warn("Consistency check: {} MongoDB document(s) without a PostgreSQL entry", orphanDocuments.size());
        }
        return new ConsistencyReportDto(entries.size(), documents.size(), orphanDocuments, entriesWithoutDocument);
    }
}
