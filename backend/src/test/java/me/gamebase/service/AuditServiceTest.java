package me.gamebase.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import me.gamebase.dto.AuditEventDto;
import me.gamebase.model.AuditAction;
import me.gamebase.model.AuditEvent;
import me.gamebase.repository.AuditEventRepository;
import me.gamebase.repository.UserRepository;

// Tests unitaires de la lecture du journal (la base est simulée par Mockito)
@ExtendWith(MockitoExtension.class)
class AuditServiceTest {

    @Mock
    private AuditEventRepository auditEventRepository;
    @Mock
    private UserRepository userRepository;

    private AuditService auditService() {
        return new AuditService(auditEventRepository, userRepository,
                Clock.fixed(Instant.parse("2026-11-29T12:00:00Z"), ZoneOffset.UTC));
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
}
