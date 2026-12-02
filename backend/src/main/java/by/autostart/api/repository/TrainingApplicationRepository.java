package by.autostart.api.repository;

import by.autostart.api.dto.admission.ApplicationQueueEntryResponse;
import by.autostart.api.dto.admission.StudentEnrollmentResponse;
import by.autostart.api.dto.admission.TrainingCategoryResponse;
import by.autostart.api.model.ApplicationEnrollmentSource;
import by.autostart.api.model.ApplicationStatus;
import by.autostart.api.model.ApplicationSubmission;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class TrainingApplicationRepository {
    private final JdbcClient jdbc;

    public TrainingApplicationRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public List<TrainingCategoryResponse> findActiveCategories() {
        return jdbc.sql("""
                SELECT code, title, note FROM training_categories
                WHERE active ORDER BY (code = 'B') DESC, code
                """).query(TrainingCategoryResponse.class).list();
    }

    public int insertSubmission(UUID id, String category, String cleanName, String cleanPhone, String cleanEmail) {
        return jdbc.sql("""
                WITH active_category AS (
                    SELECT code FROM training_categories WHERE code = :category AND active FOR SHARE
                )
                INSERT INTO training_applications (id, category_code, name, phone, email)
                SELECT :id, code, :name, :phone, :email FROM active_category
                ON CONFLICT (id) DO NOTHING
                """).param("id", id).param("category", category)
                .param("name", cleanName).param("phone", cleanPhone).param("email", cleanEmail).update();
    }

    public Optional<ApplicationSubmission> findSubmission(UUID id) {
        return jdbc.sql("""
                SELECT id, category_code AS category, name, phone, email, submitted_at
                FROM training_applications WHERE id = :id
                """).param("id", id).query(ApplicationSubmission.class).optional();
    }

    public List<ApplicationQueueEntryResponse> findQueue(int offset, int limit, ApplicationStatus status) {
        return jdbc.sql("""
                SELECT a.id, a.category_code AS category, a.name, a.phone, a.email, a.submitted_at,
                       a.status, a.manager_comment, actor.display_name AS processed_by, a.processed_at, a.version, e.number AS enrollment_number
                FROM training_applications a LEFT JOIN account actor ON actor.id = a.processed_by
                LEFT JOIN student_enrollment e ON e.application_id = a.id
                WHERE (:status IS NULL OR a.status = :status)
                ORDER BY a.submitted_at DESC, a.id DESC LIMIT :limit OFFSET :offset
                """).param("status", status == null ? null : status.name(), java.sql.Types.VARCHAR)
                .param("limit", limit).param("offset", offset).query(ApplicationQueueEntryResponse.class).list();
    }

    public Optional<String> findStatus(UUID id) {
        return jdbc.sql("SELECT status FROM training_applications WHERE id = :id")
                .param("id", id).query(String.class).optional();
    }

    public int updateStatus(UUID id, int version, String current, ApplicationStatus target, String cleanComment, UUID actor) {
        return jdbc.sql("""
                UPDATE training_applications
                SET status = :target, manager_comment = :comment, processed_by = :actor,
                    processed_at = now(), version = version + 1
                WHERE id = :id AND status = :current AND version = :version
                """).param("target", target.name()).param("comment", cleanComment)
                .param("actor", actor).param("id", id).param("current", current).param("version", version).update();
    }

    public void insertTransition(UUID id, int version, ApplicationStatus target, String cleanComment, UUID actor) {
        jdbc.sql("""
                INSERT INTO training_application_transition (application_id, version, status, comment, actor_id)
                VALUES (:id, :version, :status, :comment, :actor)
                """).param("id", id).param("version", version).param("status", target.name())
                .param("comment", cleanComment).param("actor", actor).update();
    }

    public Optional<ApplicationEnrollmentSource> lockApplication(UUID id) {
        return jdbc.sql("""
                SELECT status, category_code AS category, email FROM training_applications
                WHERE id = :id FOR UPDATE
                """).param("id", id).query(ApplicationEnrollmentSource.class).optional();
    }

    public Optional<UUID> lockActiveStudent(String normalized) {
        return jdbc.sql("""
                SELECT id FROM account WHERE email = :email AND role = 'STUDENT' AND NOT blocked FOR UPDATE
                """).param("email", normalized).query(UUID.class).optional();
    }

    public void insertEnrollment(UUID id, UUID student, String category, UUID actor) {
        jdbc.sql("""
                INSERT INTO student_enrollment (application_id, student_id, category, enrolled_by)
                VALUES (:id, :student, :category, :actor) ON CONFLICT DO NOTHING
                """).param("id", id).param("student", student).param("category", category)
                .param("actor", actor).update();
    }

    public Optional<StudentEnrollmentResponse> findEnrollment(UUID id, UUID student) {
        return jdbc.sql("""
                SELECT number, category, enrolled_at FROM student_enrollment
                WHERE application_id = :id AND student_id = :student
                """).param("id", id).param("student", student).query(StudentEnrollmentResponse.class).optional();
    }

    public Optional<StudentEnrollmentResponse> findStudentEnrollment(UUID student) {
        return jdbc.sql("""
                SELECT number, category, enrolled_at FROM student_enrollment WHERE student_id = :student
                """).param("student", student).query(StudentEnrollmentResponse.class).optional();
    }
}
