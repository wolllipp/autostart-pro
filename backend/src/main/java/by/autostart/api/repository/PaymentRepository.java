package by.autostart.api.repository;

import by.autostart.api.dto.payment.PaymentEntryResponse;
import by.autostart.api.dto.payment.PaymentRequest;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class PaymentRepository {
    public record Tuition(Integer tuitionMinor) {}

    private final JdbcClient jdbc;

    public PaymentRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public Optional<Long> findCard(UUID owner) {
        return jdbc.sql("SELECT number FROM student_enrollment WHERE student_id = :owner")
                .param("owner", owner).query(Long.class).optional();
    }

    public Optional<Tuition> findTuition(long number, boolean lock) {
        return jdbc.sql("SELECT tuition_minor FROM student_enrollment WHERE number = :number" + (lock ? " FOR UPDATE" : ""))
                .param("number", number).query(Tuition.class).optional();
    }

    public List<PaymentEntryResponse> findEntries(long number, boolean manager) {
        return jdbc.sql("""
                SELECT p.id, p.amount_minor, p.received_on, p.recorded_at,
                    CASE WHEN :manager THEN a.display_name END AS recorded_by
                FROM payment_transaction p JOIN account a ON a.id = p.recorded_by
                WHERE p.enrollment_number = :number ORDER BY p.received_on DESC, p.recorded_at DESC, p.id
                """).param("number", number).param("manager", manager).query(PaymentEntryResponse.class).list();
    }

    public int sumPaid(long number) {
        return jdbc.sql("SELECT COALESCE(sum(amount_minor), 0)::int FROM payment_transaction WHERE enrollment_number = :number")
                .param("number", number).query(Integer.class).single();
    }

    public void updateTuition(long number, int amount) {
        jdbc.sql("UPDATE student_enrollment SET tuition_minor = :amount WHERE number = :number")
                .param("number", number).param("amount", amount).update();
    }

    public Optional<PaymentEntryResponse> findEntry(long number, UUID id) {
        return jdbc.sql("""
                SELECT p.id, p.amount_minor, p.received_on, p.recorded_at, a.display_name AS recorded_by
                FROM payment_transaction p JOIN account a ON a.id = p.recorded_by
                WHERE p.enrollment_number = :number AND p.id = :id
                """).param("number", number).param("id", id).query(PaymentEntryResponse.class).optional();
    }

    public int insertPayment(long number, UUID actor, PaymentRequest input) {
        return jdbc.sql("""
                INSERT INTO payment_transaction (id, enrollment_number, amount_minor, received_on, recorded_by)
                VALUES (:id, :number, :amount, :day, :actor) ON CONFLICT (id) DO NOTHING
                """).param("id", input.requestId()).param("number", number).param("amount", input.amountMinor())
                .param("day", input.receivedOn()).param("actor", actor).update();
    }
}
