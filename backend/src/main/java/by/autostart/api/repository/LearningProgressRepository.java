package by.autostart.api.repository;

import by.autostart.api.dto.progress.*;
import by.autostart.api.model.LearningResultKind;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class LearningProgressRepository {
    public record PracticeSummary(long number, String category, int practiceLimitMinutes, int completedMinutes,
            int plannedMinutes) {}

    private final JdbcClient jdbc;

    public LearningProgressRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public List<ProgressStudentResponse> findStudents(String search, int offset, int limit) {
        return jdbc.sql("""
                SELECT e.number, a.display_name AS name, a.email, e.category
                FROM student_enrollment e JOIN account a ON a.id = e.student_id
                WHERE strpos(a.email, :search) > 0 OR strpos(e.number::text, :search) > 0
                ORDER BY e.number DESC LIMIT :limit OFFSET :offset
                """).param("search", search).param("offset", offset).param("limit", limit)
                .query(ProgressStudentResponse.class).list();
    }

    public Optional<Long> findEnrollment(UUID owner) {
        return jdbc.sql("SELECT number FROM student_enrollment WHERE student_id = :owner")
                .param("owner", owner).query(Long.class).optional();
    }

    public Optional<PracticeSummary> findPracticeSummary(long number) {
        return jdbc.sql("""
                SELECT e.number, e.category, e.practice_limit_minutes,
                    COALESCE(sum(extract(epoch FROM (s.ends_at - s.starts_at)) / 60)
                        FILTER (WHERE b.status = 'COMPLETED'), 0)::int AS completed_minutes,
                    COALESCE(sum(extract(epoch FROM (s.ends_at - s.starts_at)) / 60)
                        FILTER (WHERE b.status = 'ACTIVE'), 0)::int AS planned_minutes
                FROM student_enrollment e LEFT JOIN training_booking b
                    ON b.enrollment_number = e.number AND b.status IN ('ACTIVE', 'COMPLETED')
                LEFT JOIN training_slot s ON s.id = b.slot_id
                WHERE e.number = :number GROUP BY e.number
                """).param("number", number).query(PracticeSummary.class).optional();
    }

    public List<LearningResultResponse> findResults(long number) {
        return jdbc.sql("""
                SELECT r.id, r.kind, r.version, v.occurred_on, v.passed, v.note
                FROM learning_result r JOIN learning_result_revision v ON v.result_id = r.id AND v.version = r.version
                WHERE r.enrollment_number = :number ORDER BY v.occurred_on DESC, v.recorded_at DESC, r.id
                """).param("number", number).query(LearningResultResponse.class).list();
    }

    public List<LearningResultRevisionResponse> findHistory(long number, UUID id) {
        return jdbc.sql("""
                SELECT v.version, v.occurred_on, v.passed, v.note, a.display_name AS author, v.recorded_at
                FROM learning_result r JOIN learning_result_revision v ON v.result_id = r.id
                JOIN account a ON a.id = v.author_id
                WHERE r.id = :id AND r.enrollment_number = :number ORDER BY v.version DESC
                """).param("id", id).param("number", number).query(LearningResultRevisionResponse.class).list();
    }

    public int insertResult(long number, UUID id, LearningResultKind kind) {
        return jdbc.sql("""
                INSERT INTO learning_result (id, enrollment_number, kind)
                SELECT :id, number, :kind FROM student_enrollment WHERE number = :number
                ON CONFLICT (id) DO NOTHING
                """).param("id", id).param("number", number).param("kind", kind.name()).update();
    }

    public Optional<LearningResultResponse> findOriginal(long number, UUID id) {
        return jdbc.sql("""
                SELECT r.id, r.kind, v.version, v.occurred_on, v.passed, v.note
                FROM learning_result r JOIN learning_result_revision v ON v.result_id = r.id AND v.version = 1
                WHERE r.id = :id AND r.enrollment_number = :number
                """).param("id", id).param("number", number).query(LearningResultResponse.class).optional();
    }

    public int advanceVersion(long number, UUID id, int version) {
        return jdbc.sql("""
                UPDATE learning_result SET version = version + 1
                WHERE id = :id AND enrollment_number = :number AND version = :version
                """).param("id", id).param("number", number).param("version", version).update();
    }

    public void insertRevision(UUID id, int version, UUID author, LearningResultDetails details, String note) {
        jdbc.sql("""
                INSERT INTO learning_result_revision (result_id, version, occurred_on, passed, note, author_id)
                VALUES (:id, :version, :day, :passed, :note, :author)
                """).param("id", id).param("version", version).param("day", details.occurredOn())
                .param("passed", details.passed()).param("note", note).param("author", author).update();
    }
}
