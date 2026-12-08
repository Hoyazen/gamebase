package me.gamebase.service;

import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import me.gamebase.dto.AdminEntryDto;
import me.gamebase.dto.EntryCreateRequest;
import me.gamebase.dto.EntryUpdateRequest;
import me.gamebase.model.AuditAction;
import me.gamebase.model.Category;
import me.gamebase.model.Entry;
import me.gamebase.model.EntryDetail;
import me.gamebase.repository.EntryDetailRepository;
import me.gamebase.repository.EntryRepository;

// CRUD des fiches par l'admin.
// Pas de transaction commune entre PostgreSQL et MongoDB : PostgreSQL décide, MongoDB suit,
// et une écriture Mongo est défaite si PostgreSQL annule.
@Service
public class AdminEntryService {

    private static final Logger log = LoggerFactory.getLogger(AdminEntryService.class);

    static final String SLUG_TAKEN = "An entry with this slug already exists in this category.";
    static final String VERSION_CONFLICT = "This entry was changed by someone else. Reload it.";

    private final EntryService entryService;
    private final EntryRepository entryRepository;
    private final EntryDetailRepository entryDetailRepository;
    private final AuditService auditService;
    private final TransactionHooks transactionHooks;
    private final Clock clock;

    public AdminEntryService(EntryService entryService, EntryRepository entryRepository,
                             EntryDetailRepository entryDetailRepository, AuditService auditService,
                             TransactionHooks transactionHooks, Clock clock) {
        this.entryService = entryService;
        this.entryRepository = entryRepository;
        this.entryDetailRepository = entryDetailRepository;
        this.auditService = auditService;
        this.transactionHooks = transactionHooks;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public AdminEntryDto getEntry(String game, String category, String slug) {
        Entry entry = entryService.findEntry(game, category, slug);
        return AdminEntryDto.from(entry, game, category, currentData(game, category, slug));
    }

    @Transactional
    public AdminEntryDto createEntry(long adminId, String game, String category, EntryCreateRequest request) {
        Category target = entryService.findCategory(game, category);
        String slug = request.slug();
        checkSlugIsFree(target, slug);

        // Ordre voulu : PostgreSQL, puis le journal, puis MongoDB en dernier
        Entry entry = saveNewEntry(target, request);
        auditService.record(adminId, AuditAction.CREATE, game, category, slug, entry.getId(), null);
        writeData(game, category, slug, request.data());

        log.info("Admin {} created entry {}/{}/{}", adminId, game, category, slug);
        return AdminEntryDto.from(entry, game, category, request.data());
    }

    // 409 si le slug est déjà pris dans cette catégorie
    private void checkSlugIsFree(Category category, String slug) {
        if (entryRepository.findByCategoryIdAndSlug(category.getId(), slug).isPresent()) {
            throw new ConflictException(SLUG_TAKEN);
        }
    }

    // Construit la nouvelle fiche et l'enregistre dans PostgreSQL
    private Entry saveNewEntry(Category category, EntryCreateRequest request) {
        Entry entry = new Entry(category, request.slug(), request.name().strip(), request.rarity(),
                blankToNull(request.image()));
        entry.setShortName(blankToNull(request.shortName()));
        entry.setReleaseDate(request.releaseDate());
        entry.setUpdatedAt(Instant.now(clock));
        try {
            // flush tout de suite : un doublon créé en parallèle est refusé ici, avant MongoDB
            entryRepository.saveAndFlush(entry);
        } catch (DataIntegrityViolationException exception) {
            throw new ConflictException(SLUG_TAKEN);
        }
        return entry;
    }

    @Transactional
    public AdminEntryDto updateEntry(long adminId, String game, String category, String slug,
                                     EntryUpdateRequest request) {
        Entry entry = entryService.findEntry(game, category, slug);
        // Formulaire ouvert sur une ancienne version : on n'écrit rien
        if (entry.getVersion() != request.version()) {
            throw new ConflictException(VERSION_CONFLICT);
        }

        String name = request.name().strip();
        String shortName = blankToNull(request.shortName());
        String image = blankToNull(request.image());
        Map<String, Object> oldData = currentData(game, category, slug);

        // Champs modifiés, pour le journal
        List<String> changed = new ArrayList<>();
        addIfChanged(changed, "name", entry.getName(), name);
        addIfChanged(changed, "shortName", entry.getShortName(), shortName);
        addIfChanged(changed, "rarity", entry.getRarity(), request.rarity());
        addIfChanged(changed, "image", entry.getImage(), image);
        addIfChanged(changed, "releaseDate", entry.getReleaseDate(), request.releaseDate());
        addIfChanged(changed, "data", oldData, request.data());

        // Rien n'a changé : pas d'écriture, pas d'événement
        if (changed.isEmpty()) {
            return AdminEntryDto.from(entry, game, category, oldData);
        }

        entry.setName(name);
        entry.setShortName(shortName);
        entry.setRarity(request.rarity());
        entry.setImage(image);
        entry.setReleaseDate(request.releaseDate());
        entry.setUpdatedAt(Instant.now(clock));
        // flush tout de suite : un conflit de version échoue ici, avant MongoDB
        entryRepository.saveAndFlush(entry);
        auditService.record(adminId, AuditAction.UPDATE, game, category, slug, entry.getId(),
                String.join(", ", changed));

        if (changed.contains("data")) {
            writeData(game, category, slug, request.data());
        }

        log.info("Admin {} updated entry {}/{}/{} ({})", adminId, game, category, slug, String.join(", ", changed));
        return AdminEntryDto.from(entry, game, category, request.data());
    }

    @Transactional
    public void deleteEntry(long adminId, String game, String category, String slug) {
        Entry entry = entryService.findEntry(game, category, slug);
        Long entryId = entry.getId();

        // Favoris et tier lists suivent en cascade
        entryRepository.delete(entry);
        entryRepository.flush();
        auditService.record(adminId, AuditAction.DELETE, game, category, slug, entryId, null);

        // MongoDB après le commit : si PostgreSQL annule, le détail est toujours là
        transactionHooks.afterCommit(() -> {
            try {
                entryDetailRepository.deleteByGameAndCategoryAndSlug(game, category, slug);
            } catch (RuntimeException exception) {
                // Document orphelin, invisible sur le site, repéré par le contrôle de cohérence
                log.error("Entry {}/{}/{} deleted, but its MongoDB detail could not be deleted (orphan)",
                        game, category, slug, exception);
            }
        });

        log.info("Admin {} deleted entry {}/{}/{}", adminId, game, category, slug);
    }

    // Écrit dans MongoDB et prévoit de remettre l'ancien contenu si PostgreSQL annule
    private void writeData(String game, String category, String slug, Map<String, Object> data) {
        EntryDetail detail = entryDetailRepository.findByGameAndCategoryAndSlug(game, category, slug).orElse(null);
        // null : pas de document avant
        Map<String, Object> previous = detail == null ? null : detail.getData();
        if (detail == null) {
            detail = new EntryDetail(game, category, slug, data);
        } else {
            detail.setData(data);
        }
        entryDetailRepository.save(detail);

        transactionHooks.afterRollback(() -> restoreData(game, category, slug, previous));
    }

    // Remet MongoDB dans l'état d'avant la transaction annulée
    void restoreData(String game, String category, String slug, Map<String, Object> previous) {
        try {
            if (previous == null) {
                entryDetailRepository.deleteByGameAndCategoryAndSlug(game, category, slug);
            } else {
                EntryDetail detail = entryDetailRepository.findByGameAndCategoryAndSlug(game, category, slug)
                        .orElse(new EntryDetail(game, category, slug, previous));
                detail.setData(previous);
                entryDetailRepository.save(detail);
            }
            log.warn("PostgreSQL rolled back: MongoDB detail of {}/{}/{} restored", game, category, slug);
        } catch (RuntimeException exception) {
            // Les deux bases ne sont plus d'accord : correction à la main
            log.error("PostgreSQL rolled back, but the MongoDB detail of {}/{}/{} could not be restored",
                    game, category, slug, exception);
        }
    }

    // {} si la fiche n'a pas de détail
    private Map<String, Object> currentData(String game, String category, String slug) {
        return entryDetailRepository.findByGameAndCategoryAndSlug(game, category, slug)
                .map(EntryDetail::getData)
                .orElse(Map.of());
    }

    private static void addIfChanged(List<String> changed, String field, Object before, Object after) {
        if (!Objects.equals(before, after)) {
            changed.add(field);
        }
    }

    // Champ facultatif vide -> NULL
    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.strip();
    }
}
