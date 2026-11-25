package me.gamebase.repository;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.Map;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.index.IndexInfo;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;

import me.gamebase.model.EntryDetail;

// Vérifie le repository MongoDB et l'index unique, sur la vraie base MongoDB (Docker).
// MongoDB n'annule pas les écritures comme @Transactional le fait avec PostgreSQL :
// on utilise un jeu "test-game" qui n'existe pas en vrai, et on supprime ses documents après chaque test.
@SpringBootTest
class EntryDetailRepositoryTests {

    private static final String TEST_GAME = "test-game";

    @Autowired
    private EntryDetailRepository entryDetailRepository;
    // Utilisé seulement dans les tests, pour le nettoyage et pour lire la liste des index
    @Autowired
    private MongoTemplate mongoTemplate;

    @AfterEach
    void cleanUp() {
        mongoTemplate.remove(Query.query(Criteria.where("game").is(TEST_GAME)), EntryDetail.class);
    }

    @Test
    void uniqueIndexIsCreatedAtStartup() {
        assertThat(mongoTemplate.indexOps(EntryDetail.class).getIndexInfo())
                .filteredOn(index -> index.getName().equals("uq_entry_details_game_category_slug"))
                .singleElement()
                .satisfies(index -> assertThat(index.isUnique()).isTrue())
                .extracting(IndexInfo::getIndexFields)
                .asInstanceOf(org.assertj.core.api.InstanceOfAssertFactories.LIST)
                .hasSize(3);
    }

    @Test
    void findByGameAndCategoryAndSlug_returnsTheDetailWithItsFreeData() {
        entryDetailRepository.save(new EntryDetail(TEST_GAME, "weapons", "test-slug",
                Map.of("stats", Map.of("atk", 48))));

        assertThat(entryDetailRepository.findByGameAndCategoryAndSlug(TEST_GAME, "weapons", "test-slug"))
                .hasValueSatisfying(detail -> assertThat(detail.getData()).containsKey("stats"));
    }

    @Test
    void findByGameAndCategory_returnsOnlyTheDetailsOfThatCategory() {
        entryDetailRepository.save(new EntryDetail(TEST_GAME, "weapons", "sword", Map.of()));
        entryDetailRepository.save(new EntryDetail(TEST_GAME, "weapons", "bow", Map.of()));
        // Même jeu, autre catégorie : ne doit pas sortir dans la liste des armes
        entryDetailRepository.save(new EntryDetail(TEST_GAME, "characters", "sword", Map.of()));

        assertThat(entryDetailRepository.findByGameAndCategory(TEST_GAME, "weapons"))
                .extracting(EntryDetail::getSlug)
                .containsExactlyInAnyOrder("sword", "bow");
    }

    @Test
    void sameSlugInAnotherCategoryIsAccepted() {
        entryDetailRepository.save(new EntryDetail(TEST_GAME, "weapons", "test-slug", Map.of()));
        entryDetailRepository.save(new EntryDetail(TEST_GAME, "characters", "test-slug", Map.of()));

        assertThat(entryDetailRepository.findByGameAndCategoryAndSlug(TEST_GAME, "characters", "test-slug"))
                .isPresent();
    }

    @Test
    void duplicateGameCategorySlugIsRefusedByTheUniqueIndex() {
        entryDetailRepository.save(new EntryDetail(TEST_GAME, "weapons", "test-slug", Map.of()));

        // Spring traduit l'erreur MongoDB E11000 en DuplicateKeyException
        assertThatThrownBy(() ->
                entryDetailRepository.save(new EntryDetail(TEST_GAME, "weapons", "test-slug", Map.of())))
                .isInstanceOf(DuplicateKeyException.class);
    }
}
