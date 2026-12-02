package by.autostart.api.repository;

import by.autostart.api.dto.catalog.PublicTrainingResourceResponse;
import by.autostart.api.dto.catalog.ResourceCategoryResponse;
import by.autostart.api.dto.catalog.TrainingResourceResponse;
import by.autostart.api.model.ResourceKind;

import java.util.List;
import java.util.Locale;
import java.util.UUID;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class TrainingResourceRepository {
    private final JdbcClient jdbc;

    public TrainingResourceRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public List<PublicTrainingResourceResponse> findPublic(ResourceKind kind, int offset, int limit) {
        return jdbc.sql("""
                SELECT r.id, r.name, string_agg(c.code, ',' ORDER BY c.code) AS categories
                FROM training_resource r
                JOIN training_resource_category rc ON rc.resource_id = r.id
                JOIN training_categories c ON c.code = rc.category_code AND c.active
                WHERE r.kind = :kind AND r.active
                GROUP BY r.id ORDER BY r.name, r.id LIMIT :limit OFFSET :offset
                """).param("kind", kind.name()).param("limit", limit).param("offset", offset)
                .query((row, i) -> new PublicTrainingResourceResponse(row.getObject("id", UUID.class), row.getString("name"),
                        List.of(row.getString("categories").split(",")))).list();
    }

    public List<TrainingResourceResponse> search(ResourceKind kind, String term, String codeTerm, int offset, int limit) {
        return jdbc.sql("""
                SELECT r.id, r.code, r.name, r.active, r.version,
                       string_agg(rc.category_code, ',' ORDER BY rc.category_code) AS categories
                FROM training_resource r JOIN training_resource_category rc ON rc.resource_id = r.id
                WHERE r.kind = :kind AND (
                    strpos(r.search_name, :term) > 0 OR strpos(r.code, :codeTerm) > 0
                )
                GROUP BY r.id ORDER BY r.name, r.id LIMIT :limit OFFSET :offset
                """).param("kind", kind.name()).param("term", term).param("codeTerm", codeTerm).param("limit", limit).param("offset", offset)
                .query((row, i) -> new TrainingResourceResponse(row.getObject("id", UUID.class), row.getString("code"),
                        row.getString("name"), row.getBoolean("active"), row.getInt("version"),
                        List.of(row.getString("categories").split(",")))).list();
    }

    public List<ResourceCategoryResponse> findCategories() {
        return jdbc.sql("SELECT code, active FROM training_categories ORDER BY code")
                .query(ResourceCategoryResponse.class).list();
    }

    public void insertResource(UUID resourceId, ResourceKind kind, String code, String name) {
        jdbc.sql("INSERT INTO training_resource (id, kind, code, name, search_name) VALUES (:id, :kind, :code, :name, :searchName)")
                        .param("id", resourceId).param("kind", kind.name()).param("code", code).param("name", name)
                        .param("searchName", name.toLowerCase(Locale.ROOT)).update();
    }

    public int updateResource(UUID id, ResourceKind kind, String code, String name, int version) {
        return jdbc.sql("""
                        UPDATE training_resource SET code = :code, name = :name, search_name = :searchName, version = version + 1
                        WHERE id = :id AND kind = :kind AND version = :version
                        """).param("id", id).param("kind", kind.name()).param("code", code).param("name", name)
                        .param("searchName", name.toLowerCase(Locale.ROOT)).param("version", version).update();
    }

    public List<String> findCategoryCodes(UUID resourceId) {
        return jdbc.sql("""
                SELECT category_code FROM training_resource_category WHERE resource_id = :id ORDER BY category_code
                """).param("id", resourceId).query(String.class).list();
    }

    public List<String> lockActiveCategories(List<String> categories) {
        return jdbc.sql("""
                    SELECT code FROM training_categories WHERE code IN (:codes) AND active ORDER BY code FOR SHARE
                    """).param("codes", categories).query(String.class).list();
    }

    public void deleteCategories(UUID resourceId) {
        jdbc.sql("DELETE FROM training_resource_category WHERE resource_id = :id").param("id", resourceId).update();
    }

    public void insertCategory(UUID resourceId, String category) {
        jdbc.sql("INSERT INTO training_resource_category (resource_id, category_code) VALUES (:id, :category)")
                        .param("id", resourceId).param("category", category).update();
    }

    public TrainingResourceResponse readSavedResource(UUID resourceId, String code, String name, List<String> categories) {
        return jdbc.sql("SELECT active, version FROM training_resource WHERE id = :id").param("id", resourceId)
                .query((row, i) -> new TrainingResourceResponse(resourceId, code, name, row.getBoolean("active"),
                        row.getInt("version"), categories)).single();
    }

    public int updateAvailability(ResourceKind kind, UUID id, int version, boolean active) {
        return jdbc.sql("""
                UPDATE training_resource SET active = :active, version = version + 1
                WHERE id = :id AND kind = :kind AND version = :version
                """).param("id", id).param("kind", kind.name()).param("version", version).param("active", active).update();
    }

    public List<String> findScheduledCategories(UUID id) {
        return jdbc.sql("""
                SELECT DISTINCT category FROM training_slot
                WHERE status = 'PUBLISHED' AND ends_at > clock_timestamp()
                    AND (instructor_id = :id OR vehicle_id = :id)
                """).param("id", id).query(String.class).list();
    }

    public boolean exists(ResourceKind kind, UUID id) {
        return jdbc.sql("SELECT EXISTS (SELECT 1 FROM training_resource WHERE id = :id AND kind = :kind)")
                .param("id", id).param("kind", kind.name()).query(Boolean.class).single();
    }
}
