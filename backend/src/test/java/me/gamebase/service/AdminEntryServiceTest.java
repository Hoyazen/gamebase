package me.gamebase.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InOrder;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import me.gamebase.dto.AdminEntryDto;
import me.gamebase.dto.EntryCreateRequest;
import me.gamebase.dto.EntryUpdateRequest;
import me.gamebase.model.AuditAction;
import me.gamebase.model.Category;
import me.gamebase.model.Entry;
import me.gamebase.model.EntryDetail;
import me.gamebase.model.Game;
import me.gamebase.repository.EntryDetailRepository;
import me.gamebase.repository.EntryRepository;

// Tests unitaires du service d'admin, sans base : repositories, audit et transaction simulés.
// Ils vérifient l'ORDRE des écritures (PostgreSQL, audit, puis MongoDB) et ce qui est enregistré
// pour la fin de la transaction (TransactionHooks). Le vrai rollback est testé dans AdminEntryIntegrationTest.
@ExtendWith(MockitoExtension.class)
class AdminEntryServiceTest {

    private static final long ADMIN_ID = 1L;
    private static final String GAME = "silver-palace";
    private static final String CATEGORY = "weapons";
    // Horloge fixe : updated_at a une valeur connue
    private static final Instant NOW = Instant.parse("2026-11-27T10:00:00Z");

    @Mock
    private EntryService entryService;
    @Mock
    private EntryRepository entryRepository;
    @Mock
    private EntryDetailRepository entryDetailRepository;
    @Mock
    private AuditService auditService;
    @Mock
    private TransactionHooks transactionHooks;

    private AdminEntryService service;
    private Category weapons;
    private Entry bloodbath;

    @BeforeEach
    void setUp() {
        service = new AdminEntryService(entryService, entryRepository, entryDetailRepository, auditService,
                transactionHooks, Clock.fixed(NOW, ZoneOffset.UTC));
        weapons = new Category(new Game(GAME, "Silver Palace", null, null, null), CATEGORY, "Weapons", null, null, 1);
        ReflectionTestUtils.setField(weapons, "id", 3L);
        bloodbath = new Entry(weapons, "bloodbath", "The Bloodbath Mystery", (short) 5, null);
        ReflectionTestUtils.setField(bloodbath, "id", 7L);
        ReflectionTestUtils.setField(bloodbath, "version", 2);
    }

    private static EntryCreateRequest createRequest(Map<String, Object> data) {
        return new EntryCreateRequest("new-sword", "  New Sword  ", " ", (short) 4, "", null, data);
    }

    private static EntryUpdateRequest updateRequest(int version, String name, Map<String, Object> data) {
        return new EntryUpdateRequest(version, name, null, (short) 5, null, null, data);
    }

    // La compensation enregistrée pour un rollback (le Runnable donné à TransactionHooks)
    private Runnable capturedRollback() {
        ArgumentCaptor<Runnable> action = ArgumentCaptor.forClass(Runnable.class);
        verify(transactionHooks).afterRollback(action.capture());
        return action.getValue();
    }

    // ----- Création -----

    @Test
    void creationDansLOrdrePostgresAuditPuisMongo() {
        when(entryService.findCategory(GAME, CATEGORY)).thenReturn(weapons);
        when(entryRepository.findByCategoryIdAndSlug(3L, "new-sword")).thenReturn(Optional.empty());
        when(entryDetailRepository.findByGameAndCategoryAndSlug(GAME, CATEGORY, "new-sword")).thenReturn(Optional.empty());

        AdminEntryDto created = service.createEntry(ADMIN_ID, GAME, CATEGORY, createRequest(Map.of("atk", 48)));

        InOrder order = inOrder(entryRepository, auditService, entryDetailRepository, transactionHooks);
        order.verify(entryRepository).saveAndFlush(any(Entry.class));
        order.verify(auditService).record(eq(ADMIN_ID), eq(AuditAction.CREATE), eq(GAME), eq(CATEGORY),
                eq("new-sword"), any(), isNull());
        order.verify(entryDetailRepository).save(any(EntryDetail.class));
        // La compensation n'est enregistrée qu'APRÈS l'écriture MongoDB réussie
        order.verify(transactionHooks).afterRollback(any());

        // Nom sans espaces autour, champs vides enregistrés comme absents, date de l'horloge
        assertThat(created.name()).isEqualTo("New Sword");
        assertThat(created.shortName()).isNull();
        assertThat(created.image()).isNull();
        assertThat(created.updatedAt()).isEqualTo(NOW);
        assertThat(created.data()).containsEntry("atk", 48);
    }

    @Test
    void slugDejaPrisDansLaCategorie409SansRienEcrire() {
        when(entryService.findCategory(GAME, CATEGORY)).thenReturn(weapons);
        when(entryRepository.findByCategoryIdAndSlug(3L, "new-sword")).thenReturn(Optional.of(bloodbath));

        assertThatThrownBy(() -> service.createEntry(ADMIN_ID, GAME, CATEGORY, createRequest(Map.of())))
                .isInstanceOf(ConflictException.class)
                .hasMessage(AdminEntryService.SLUG_TAKEN);
        verify(entryRepository, never()).saveAndFlush(any());
        verifyNoInteractions(auditService, entryDetailRepository, transactionHooks);
    }

    @Test
    void mongoEnPanneLExceptionRemonteEtAucuneCompensationNEstEnregistree() {
        when(entryService.findCategory(GAME, CATEGORY)).thenReturn(weapons);
        when(entryRepository.findByCategoryIdAndSlug(3L, "new-sword")).thenReturn(Optional.empty());
        when(entryDetailRepository.findByGameAndCategoryAndSlug(GAME, CATEGORY, "new-sword")).thenReturn(Optional.empty());
        doThrow(new IllegalStateException("MongoDB down")).when(entryDetailRepository).save(any());

        // L'exception sort de la méthode @Transactional : Spring annule PostgreSQL (testé en intégration)
        assertThatThrownBy(() -> service.createEntry(ADMIN_ID, GAME, CATEGORY, createRequest(Map.of())))
                .hasMessage("MongoDB down");
        // MongoDB n'a rien écrit : rien à défaire
        verify(transactionHooks, never()).afterRollback(any());
    }

    @Test
    void compensationDUneCreationSupprimeLeDocument() {
        when(entryService.findCategory(GAME, CATEGORY)).thenReturn(weapons);
        when(entryRepository.findByCategoryIdAndSlug(3L, "new-sword")).thenReturn(Optional.empty());
        when(entryDetailRepository.findByGameAndCategoryAndSlug(GAME, CATEGORY, "new-sword")).thenReturn(Optional.empty());
        service.createEntry(ADMIN_ID, GAME, CATEGORY, createRequest(Map.of("atk", 48)));

        // PostgreSQL annule : le document qui n'existait pas avant est supprimé
        capturedRollback().run();

        verify(entryDetailRepository).deleteByGameAndCategoryAndSlug(GAME, CATEGORY, "new-sword");
    }

    // ----- Modification -----

    @Test
    void versionDepasseeRepond409SansRienEcrire() {
        when(entryService.findEntry(GAME, CATEGORY, "bloodbath")).thenReturn(bloodbath);

        assertThatThrownBy(() -> service.updateEntry(ADMIN_ID, GAME, CATEGORY, "bloodbath",
                updateRequest(1, "Renamed", Map.of())))
                .isInstanceOf(ConflictException.class)
                .hasMessage(AdminEntryService.VERSION_CONFLICT);
        verify(entryRepository, never()).saveAndFlush(any());
        verifyNoInteractions(auditService, entryDetailRepository, transactionHooks);
    }

    @Test
    void modificationNoteLesChampsChangesEtLaDate() {
        when(entryService.findEntry(GAME, CATEGORY, "bloodbath")).thenReturn(bloodbath);
        EntryDetail detail = new EntryDetail(GAME, CATEGORY, "bloodbath", Map.of("atk", 48));
        when(entryDetailRepository.findByGameAndCategoryAndSlug(GAME, CATEGORY, "bloodbath"))
                .thenReturn(Optional.of(detail));

        AdminEntryDto updated = service.updateEntry(ADMIN_ID, GAME, CATEGORY, "bloodbath",
                updateRequest(2, "Bloodbath", Map.of("atk", 50)));

        verify(auditService).record(ADMIN_ID, AuditAction.UPDATE, GAME, CATEGORY, "bloodbath", 7L, "name, data");
        verify(entryDetailRepository).save(detail);
        assertThat(detail.getData()).containsEntry("atk", 50);
        assertThat(updated.name()).isEqualTo("Bloodbath");
        assertThat(updated.updatedAt()).isEqualTo(NOW);
    }

    @Test
    void modificationSansDataNeTouchePasMongo() {
        when(entryService.findEntry(GAME, CATEGORY, "bloodbath")).thenReturn(bloodbath);
        when(entryDetailRepository.findByGameAndCategoryAndSlug(GAME, CATEGORY, "bloodbath"))
                .thenReturn(Optional.of(new EntryDetail(GAME, CATEGORY, "bloodbath", Map.of("atk", 48))));

        service.updateEntry(ADMIN_ID, GAME, CATEGORY, "bloodbath", updateRequest(2, "Renamed", Map.of("atk", 48)));

        verify(auditService).record(ADMIN_ID, AuditAction.UPDATE, GAME, CATEGORY, "bloodbath", 7L, "name");
        verify(entryDetailRepository, never()).save(any());
        verifyNoInteractions(transactionHooks);
    }

    @Test
    void sansAucunChangementRienNEstEcrit() {
        when(entryService.findEntry(GAME, CATEGORY, "bloodbath")).thenReturn(bloodbath);
        when(entryDetailRepository.findByGameAndCategoryAndSlug(GAME, CATEGORY, "bloodbath"))
                .thenReturn(Optional.empty());

        // Même nom, même rareté, data vide = pas de document
        AdminEntryDto result = service.updateEntry(ADMIN_ID, GAME, CATEGORY, "bloodbath",
                updateRequest(2, "The Bloodbath Mystery", Map.of()));

        verify(entryRepository, never()).saveAndFlush(any());
        verifyNoInteractions(auditService, transactionHooks);
        assertThat(result.updatedAt()).isNull();
    }

    @Test
    void compensationDUneModificationRemetLAncienContenu() {
        when(entryService.findEntry(GAME, CATEGORY, "bloodbath")).thenReturn(bloodbath);
        Map<String, Object> before = new HashMap<>(Map.of("atk", 48));
        EntryDetail detail = new EntryDetail(GAME, CATEGORY, "bloodbath", before);
        when(entryDetailRepository.findByGameAndCategoryAndSlug(GAME, CATEGORY, "bloodbath"))
                .thenReturn(Optional.of(detail));
        service.updateEntry(ADMIN_ID, GAME, CATEGORY, "bloodbath", updateRequest(2, "Bloodbath", Map.of("atk", 99)));
        assertThat(detail.getData()).containsEntry("atk", 99);

        capturedRollback().run();

        assertThat(detail.getData()).isEqualTo(Map.of("atk", 48));
    }

    @Test
    void uneCompensationQuiEchoueNeLancePasDException() {
        doThrow(new IllegalStateException("MongoDB down"))
                .when(entryDetailRepository).deleteByGameAndCategoryAndSlug(anyString(), anyString(), anyString());

        // Elle est écrite dans les logs (ERROR) : l'exception d'origine reste celle que voit l'admin
        service.restoreData(GAME, CATEGORY, "bloodbath", null);
    }

    // ----- Suppression -----

    @Test
    void suppressionPostgresEtAuditMaintenantMongoApresLeCommit() {
        when(entryService.findEntry(GAME, CATEGORY, "bloodbath")).thenReturn(bloodbath);

        service.deleteEntry(ADMIN_ID, GAME, CATEGORY, "bloodbath");

        InOrder order = inOrder(entryRepository, auditService);
        order.verify(entryRepository).delete(bloodbath);
        order.verify(entryRepository).flush();
        order.verify(auditService).record(ADMIN_ID, AuditAction.DELETE, GAME, CATEGORY, "bloodbath", 7L, null);
        // MongoDB n'est pas touché pendant la transaction...
        verify(entryDetailRepository, never()).deleteByGameAndCategoryAndSlug(anyString(), anyString(), anyString());

        // ... seulement quand le commit a réussi
        ArgumentCaptor<Runnable> afterCommit = ArgumentCaptor.forClass(Runnable.class);
        verify(transactionHooks).afterCommit(afterCommit.capture());
        afterCommit.getValue().run();
        verify(entryDetailRepository).deleteByGameAndCategoryAndSlug(GAME, CATEGORY, "bloodbath");
    }

    @Test
    void ficheInconnueAucuneEcriture() {
        when(entryService.findEntry(GAME, CATEGORY, "nope")).thenThrow(new NotFoundException("Entry 'nope' not found"));

        assertThatThrownBy(() -> service.deleteEntry(ADMIN_ID, GAME, CATEGORY, "nope"))
                .isInstanceOf(NotFoundException.class);
        verifyNoInteractions(entryRepository, auditService, transactionHooks);
        verify(auditService, never()).record(anyLong(), any(), any(), any(), any(), any(), any());
    }
}
