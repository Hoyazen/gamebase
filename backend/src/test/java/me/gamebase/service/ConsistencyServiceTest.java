package me.gamebase.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;

import me.gamebase.dto.ConsistencyReportDto;
import me.gamebase.dto.EntryKeyDto;
import me.gamebase.model.EntryDetail;
import me.gamebase.repository.EntryDetailRepository;
import me.gamebase.repository.EntryRepository;

// Tests unitaires du contrôle de cohérence (les deux bases sont simulées par Mockito)
@ExtendWith({MockitoExtension.class, OutputCaptureExtension.class})
class ConsistencyServiceTest {

    @Mock
    private EntryRepository entryRepository;
    @Mock
    private EntryDetailRepository entryDetailRepository;

    private ConsistencyService service() {
        return new ConsistencyService(entryRepository, entryDetailRepository);
    }

    private static EntryKeyDto key(String category, String slug) {
        return new EntryKeyDto("silver-palace", category, slug);
    }

    // Un document MongoDB tel que renvoyé par la projection : sans data
    private static EntryDetail document(String category, String slug) {
        return new EntryDetail("silver-palace", category, slug, null);
    }

    @Test
    void basesCoherentes_aucuneDifference() {
        when(entryRepository.findAllKeys()).thenReturn(List.of(key("weapons", "bloodbath")));
        when(entryDetailRepository.findAllKeys()).thenReturn(List.of(document("weapons", "bloodbath")));

        ConsistencyReportDto report = service().check();

        assertThat(report).isEqualTo(new ConsistencyReportDto(1, 1, List.of(), List.of()));
    }

    @Test
    void trouveLesDocumentsOrphelinsEtLesFichesSansDocument(CapturedOutput output) {
        when(entryRepository.findAllKeys()).thenReturn(List.of(
                key("weapons", "bloodbath"), key("catalysts", "ember")));
        when(entryDetailRepository.findAllKeys()).thenReturn(List.of(
                document("weapons", "bloodbath"), document("weapons", "ghost-blade")));

        ConsistencyReportDto report = service().check();

        assertThat(report.entriesChecked()).isEqualTo(2);
        assertThat(report.documentsChecked()).isEqualTo(2);
        assertThat(report.orphanDocuments()).containsExactly(key("weapons", "ghost-blade"));
        assertThat(report.entriesWithoutDocument()).containsExactly(key("catalysts", "ember"));
        // Le log donne le nombre, jamais le slug (texte venu de MongoDB, CWE-117)
        assertThat(output).contains("Consistency check: 1 MongoDB document(s) without a PostgreSQL entry");
        assertThat(output).doesNotContain("ghost-blade");
    }

    // Un slug n'est unique que dans sa catégorie : il faut les trois clés pour parler de la même fiche
    @Test
    void lesTroisClesComptent_unMemeSlugDansUneAutreCategorieNeCorrespondPas() {
        when(entryRepository.findAllKeys()).thenReturn(List.of(key("characters", "cinderella")));
        when(entryDetailRepository.findAllKeys()).thenReturn(List.of(document("weapons", "cinderella")));

        ConsistencyReportDto report = service().check();

        assertThat(report.orphanDocuments()).containsExactly(key("weapons", "cinderella"));
        assertThat(report.entriesWithoutDocument()).containsExactly(key("characters", "cinderella"));
    }

    @Test
    void aucunLogQuandIlNYAPasDOrphelin(CapturedOutput output) {
        // Une fiche sans document est souvent normale (catalysts) : pas d'alerte dans les logs
        when(entryRepository.findAllKeys()).thenReturn(List.of(key("catalysts", "ember")));
        when(entryDetailRepository.findAllKeys()).thenReturn(List.of());

        service().check();

        assertThat(output).doesNotContain("Consistency check");
    }
}
