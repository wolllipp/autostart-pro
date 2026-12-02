package by.autostart.api.repository;

import by.autostart.api.dto.payment.CategoryCountResponse;
import by.autostart.api.dto.payment.ExamCountsResponse;
import by.autostart.api.dto.payment.InstructorLoadResponse;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class DashboardRepository {
    private final JdbcClient jdbc;

    public DashboardRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public long revenue(LocalDate from, LocalDate to) {
        return jdbc.sql("SELECT COALESCE(sum(amount_minor), 0) FROM payment_transaction WHERE received_on >= :from AND received_on < :to")
                .param("from", from).param("to", to).query(Long.class).single();
    }

    public List<CategoryCountResponse> categories(OffsetDateTime from, OffsetDateTime to) {
        return jdbc.sql("""
                SELECT category, count(*) AS count FROM student_enrollment
                WHERE enrolled_at >= :from AND enrolled_at < :to GROUP BY category ORDER BY category
                """).param("from", from).param("to", to).query(CategoryCountResponse.class).list();
    }

    public List<InstructorLoadResponse> instructors(OffsetDateTime from, OffsetDateTime to) {
        return jdbc.sql("""
                SELECT i.id, i.name AS instructor,
                    sum(extract(epoch FROM (s.ends_at - s.starts_at)) / 60)::bigint AS minutes, count(*) AS lessons
                FROM training_slot s JOIN training_resource i ON i.id = s.instructor_id
                WHERE s.kind = 'PRACTICE' AND s.status = 'COMPLETED' AND s.starts_at >= :from AND s.starts_at < :to
                GROUP BY i.id ORDER BY minutes DESC, i.name, i.id
                """).param("from", from).param("to", to).query(InstructorLoadResponse.class).list();
    }

    public List<ExamCountsResponse> exams(LocalDate from, LocalDate to) {
        return jdbc.sql("""
                SELECT r.kind, count(*) AS attempts, count(*) FILTER (WHERE v.passed) AS passed
                FROM learning_result r JOIN learning_result_revision v ON v.result_id = r.id AND v.version = r.version
                WHERE r.kind IN ('INTERNAL_EXAM', 'FINAL_EXAM') AND v.occurred_on >= :from AND v.occurred_on < :to
                GROUP BY r.kind ORDER BY r.kind DESC
                """).param("from", from).param("to", to).query(ExamCountsResponse.class).list();
    }
}
