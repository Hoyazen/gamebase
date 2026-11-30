package me.gamebase.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.test.util.ReflectionTestUtils;

import me.gamebase.dto.AuditEventDto;
import me.gamebase.model.AuditAction;
import me.gamebase.model.AuditEvent;
import me.gamebase.repository.AuditEventRepository;
import me.gamebase.repository.UserRepository;

// Tests unitaires de la lecture et de la purge du journal (la base est simulée par Mockito).
// OutputCaptureExtension : lit ce que le service écrit dans les logs.
@ExtendWith({MockitoExtension.class, OutputCaptureExtension.class})
class AuditServiceTest {

    @Mock
    private AuditEventRepository auditEventRepository;
    @Mock
    private UserRepository userRepository;

    private AuditService auditService() {
        return auditServiceAt("2026-11-29T12:00:00Z");
    }

    // Le service avec une horloge arrêtée à la date donnée (la Clock de TimeConfig, remplacée)
    private AuditService auditServiceAt(String now) {
        return new AuditService(auditEventRepository, userRepository,
                Clock.fixed(Instant.parse(now), ZoneOffset.UTC));
    }

    // Un événement comme ceux de la base : l'id est donné par PostgreSQL, ici écrit à la main
    private static AuditEvent event(long id, AuditAction action, String slug, String changedFields, String date) {
        AuditEvent event = new AuditEvent(7L, "admin-ashley", action, "silver-palace", "weapons", slug,
                40L + id, changedFields, Instant.parse(date));
        ReflectionTestUtils.setField(event, "id", id);
        return event;
    }

    @Test
    void recentEvents_renvoieLesEvenementsDuDepotEnDto_dansLeMemeOrdre() {
        when(auditEventRepository.findTop50ByOrderByCreatedAtDescIdDesc()).thenReturn(List.of(
                event(2, AuditAction.UPDATE, "bloodbath", "name, data", "2026-11-29T10:00:00Z"),
                event(1, AuditAction.CREATE, "bloodbath", null, "2026-11-28T10:00:00Z")));

        List<AuditEventDto> events = auditService().recentEvents();

        // Le tri et la limite de 50 sont faits par la requête : le service garde l'ordre du dépôt
        assertThat(events).containsExactly(
                new AuditEventDto(2, "admin-ashley", AuditAction.UPDATE, "silver-palace", "weapons", "bloodbath",
                        "name, data", Instant.parse("2026-11-29T10:00:00Z")),
                new AuditEventDto(1, "admin-ashley", AuditAction.CREATE, "silver-palace", "weapons", "bloodbath",
                        null, Instant.parse("2026-11-28T10:00:00Z")));
    }

    @Test
    void recentEvents_renvoieUneListeVideSansEvenement() {
        when(auditEventRepository.findTop50ByOrderByCreatedAtDescIdDesc()).thenReturn(List.of());

        assertThat(auditService().recentEvents()).isEmpty();
    }

    // ----- Purge (conservation d'un an, RGPD) -----

    @Test
    void purge_supprimeCeQuiAPlusDUnAnSelonLHorloge_etEcritLeNombreDansLesLogs(CapturedOutput output) {
        Instant limit = Instant.parse("2025-11-29T12:00:00Z");
        when(auditEventRepository.deleteOlderThan(limit)).thenReturn(3);

        int deleted = auditService().purgeOldEvents();

        // La limite vient de l'horloge (29/11/2026 12:00 UTC) : exactement un an avant
        verify(auditEventRepository).deleteOlderThan(limit);
        assertThat(deleted).isEqualTo(3);
        assertThat(output).contains("Audit purge: 3 event(s) older than 2025-11-29T12:00:00Z deleted");
    }

    @Test
    void purge_ecritAussiLeLogQuandRienNEstSupprime(CapturedOutput output) {
        when(auditEventRepository.deleteOlderThan(Instant.parse("2025-11-29T12:00:00Z"))).thenReturn(0);

        assertThat(auditService().purgeOldEvents()).isZero();
        // Une ligne chaque nuit, même à 0 : on voit que la tâche a bien tourné
        assertThat(output).contains("Audit purge: 0 event(s)");
    }

    @Test
    void purge_unAnSuitLeCalendrier_le29FevrierDonneLe28FevrierDeLAnneePrecedente() {
        auditServiceAt("2028-02-29T03:00:00Z").purgeOldEvents();

        // Avec « 365 jours », la limite serait le 1er mars 2027 (l'année 2028 a 366 jours) :
        // les événements du 28 février 2027, qui n'ont pas encore un an, seraient supprimés trop tôt
        verify(auditEventRepository).deleteOlderThan(Instant.parse("2027-02-28T03:00:00Z"));
    }
}
