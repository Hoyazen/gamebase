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

// Création, modification et suppression des fiches par l'admin.
//
// Une fiche = une ligne PostgreSQL (entries) + un document MongoDB (entry_details), sans transaction
// commune. Règle : PostgreSQL décide, MongoDB suit (plan-etape-4.md, partie 2).
//   - Création et modification : PostgreSQL d'abord, avec flush pour que les erreurs de contraintes
//     arrivent tout de suite ; puis MongoDB ; puis le commit. Si MongoDB échoue, l'exception annule
//     PostgreSQL. Si c'est le commit qui échoue, l'écriture MongoDB est défaite (compensation).
//   - Suppression : PostgreSQL seulement dans la transaction ; MongoDB APRÈS le commit. Au pire,
//     il reste un document orphelin, invisible sur le site.
// Chaque action écrit aussi un événement d'audit, dans la même transaction (AuditService).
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

    // La fiche à modifier, avec sa version (404 si le jeu, la catégorie ou la fiche n'existe pas)
    @Transactional(readOnly = true)
    public AdminEntryDto getEntry(String game, String category, String slug) {
        Entry entry = entryService.findEntry(game, category, slug);
        return AdminEntryDto.from(entry, game, category, currentData(game, category, slug));
    }

    @Transactional
    public AdminEntryDto createEntry(long adminId, String game, String category, EntryCreateRequest request) {
        Category target = entryService.findCategory(game, category);
        String slug = request.slug();
        if (entryRepository.findByCategoryIdAndSlug(target.getId(), slug).isPresent()) {
            throw new ConflictException(SLUG_TAKEN);
        }

        // 1. PostgreSQL : la fiche et sa trace
        Entry entry = new Entry(target, slug, request.name().strip(), request.rarity(), blankToNull(request.image()));
        entry.setShortName(blankToNull(request.shortName()));
        entry.setReleaseDate(request.releaseDate());
        entry.setUpdatedAt(Instant.now(clock));
        try {
            // saveAndFlush : l'INSERT part maintenant. Si un autre admin a créé le même slug entre la
            // vérification ci-dessus et cette ligne, uq_entries_category_slug le refuse ici, avant MongoDB.
            entryRepository.saveAndFlush(entry);
        } catch (DataIntegrityViolationException exception) {
            throw new ConflictException(SLUG_TAKEN);
        }
        auditService.record(adminId, AuditAction.CREATE, game, category, slug, entry.getId(), null);

        // 2. MongoDB, puis la compensation si PostgreSQL annule plus tard
        writeData(game, category, slug, request.data());

        log.info("Admin {} created entry {}/{}/{}", adminId, game, category, slug);
        return AdminEntryDto.from(entry, game, category, request.data());
    }

    @Transactional
    public AdminEntryDto updateEntry(long adminId, String game, String category, String slug,
                                     EntryUpdateRequest request) {
        Entry entry = entryService.findEntry(game, category, slug);
        // Verrou optimiste : le formulaire a été ouvert sur une autre version de la fiche.
        // Rien n'est écrit, ni dans PostgreSQL ni dans MongoDB.
        if (entry.getVersion() != request.version()) {
            throw new ConflictException(VERSION_CONFLICT);
        }

        String name = request.name().strip();
        String shortName = blankToNull(request.shortName());
        String image = blankToNull(request.image());
        Map<String, Object> oldData = currentData(game, category, slug);

        // Les champs qui changent vraiment, pour le journal ("name, rarity, data")
        List<String> changed = new ArrayList<>();
        addIfChanged(changed, "name", entry.getName(), name);
        addIfChanged(changed, "shortName", entry.getShortName(), shortName);
        addIfChanged(changed, "rarity", entry.getRarity(), request.rarity());
        addIfChanged(changed, "image", entry.getImage(), image);
        addIfChanged(changed, "releaseDate", entry.getReleaseDate(), request.releaseDate());
        addIfChanged(changed, "data", oldData, request.data());

        // Rien ne change : rien n'est écrit (ni date, ni version, ni événement d'audit)
        if (changed.isEmpty()) {
            return AdminEntryDto.from(entry, game, category, oldData);
        }

        // 1. PostgreSQL : la fiche (version augmentée par Hibernate) et sa trace
        entry.setName(name);
        entry.setShortName(shortName);
        entry.setRarity(request.rarity());
        entry.setImage(image);
        entry.setReleaseDate(request.releaseDate());
        entry.setUpdatedAt(Instant.now(clock));
        // flush : l'UPDATE part maintenant, avec "WHERE version = ?". Si une autre transaction vient de
        // modifier la ligne, Hibernate lance une exception ici (409, GlobalExceptionHandler), avant MongoDB.
        entryRepository.saveAndFlush(entry);
        auditService.record(adminId, AuditAction.UPDATE, game, category, slug, entry.getId(),
                String.join(", ", changed));

        // 2. MongoDB, seulement si data change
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

        // 1. PostgreSQL : la base supprime aussi les favoris et les places dans les tier lists
        //    (ON DELETE CASCADE). flush : les erreurs arrivent maintenant.
        entryRepository.delete(entry);
        entryRepository.flush();
        auditService.record(adminId, AuditAction.DELETE, game, category, slug, entryId, null);

        // 2. MongoDB seulement après le commit : si PostgreSQL annule, le détail est toujours là
        transactionHooks.afterCommit(() -> {
            try {
                entryDetailRepository.deleteByGameAndCategoryAndSlug(game, category, slug);
            } catch (RuntimeException exception) {
                // La fiche est supprimée ; il reste un document orphelin, invisible sur le site.
                // Il sera listé par le contrôle de cohérence (4e).
                log.error("Entry {}/{}/{} deleted, but its MongoDB detail could not be deleted (orphan)",
                        game, category, slug, exception);
            }
        });

        log.info("Admin {} deleted entry {}/{}/{}", adminId, game, category, slug);
    }

    // Écrit le document MongoDB (création ou remplacement de data), puis enregistre la compensation :
    // si la transaction PostgreSQL est annulée ensuite, l'ancien contenu est remis (ou le document
    // supprimé s'il n'existait pas). La compensation n'est enregistrée qu'après une écriture réussie :
    // si MongoDB échoue, il n'y a rien à défaire.
    private void writeData(String game, String category, String slug, Map<String, Object> data) {
        EntryDetail detail = entryDetailRepository.findByGameAndCategoryAndSlug(game, category, slug).orElse(null);
        // null : pas de document avant cette écriture
        Map<String, Object> previous = detail == null ? null : detail.getData();
        if (detail == null) {
            detail = new EntryDetail(game, category, slug, data);
        } else {
            detail.setData(data);
        }
        entryDetailRepository.save(detail);

        transactionHooks.afterRollback(() -> restoreData(game, category, slug, previous));
    }

    // Compensation : remet MongoDB dans l'état d'avant la transaction annulée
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
            // Les deux bases se contredisent : à corriger à la main (contrôle de cohérence, 4e)
            log.error("PostgreSQL rolled back, but the MongoDB detail of {}/{}/{} could not be restored",
                    game, category, slug, exception);
        }
    }

    // Le contenu MongoDB actuel d'une fiche, {} si elle n'a pas de détail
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

    // Un champ texte facultatif laissé vide dans le formulaire est enregistré comme absent (NULL)
    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.strip();
    }
}
