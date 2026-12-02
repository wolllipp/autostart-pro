package by.autostart.api.repository;

import by.autostart.api.dto.schedule.ScheduleResourceResponse;
import by.autostart.api.dto.schedule.TrainingBookingResponse;
import by.autostart.api.dto.schedule.TrainingSlotResponse;
import by.autostart.api.model.BookingEligibility;
import by.autostart.api.model.SlotDraft;
import by.autostart.api.model.SlotStatus;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class TrainingScheduleRepository {
    private final JdbcClient jdbc;

    public TrainingScheduleRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }
    private static final String SLOTS = """
            SELECT s.*, i.name AS instructor, v.name AS vehicle,
                (SELECT count(*)::int FROM training_booking b WHERE b.slot_id = s.id AND b.status = 'ACTIVE') AS booked
            FROM training_slot s
            LEFT JOIN training_resource i ON i.id = s.instructor_id
            LEFT JOIN training_resource v ON v.id = s.vehicle_id
            """;

    public List<TrainingSlotResponse> findCalendar(OffsetDateTime from, OffsetDateTime to) {
        return jdbc.sql(SLOTS + " WHERE s.starts_at < :to AND s.ends_at > :from ORDER BY s.starts_at, s.id")
                .param("from", from).param("to", to).query(TrainingSlotResponse.class).list();
    }

    public List<ScheduleResourceResponse> findAvailableResources() {
        return jdbc.sql("""
                SELECT r.id, r.kind, r.name, c.code AS category
                FROM training_resource r JOIN training_resource_category rc ON rc.resource_id = r.id
                JOIN training_categories c ON c.code = rc.category_code
                WHERE r.active AND c.active ORDER BY r.name, r.id, c.code
                """).query(ScheduleResourceResponse.class).list();
    }

    public List<String> findAvailableCategories() {
        return jdbc.sql("SELECT code FROM training_categories WHERE active ORDER BY code").query(String.class).list();
    }

    public boolean hasResourceOverlap(UUID slotId, UUID instructor, UUID vehicle, OffsetDateTime start, OffsetDateTime end) {
        return jdbc.sql("""
                SELECT EXISTS (SELECT 1 FROM training_slot
                    WHERE id <> :id AND status = 'PUBLISHED' AND (instructor_id = :instructor OR vehicle_id = :vehicle)
                    AND starts_at < :ends AND ends_at > :starts)
                """).param("id", slotId).param("instructor", instructor).param("vehicle", vehicle)
                .param("starts", start).param("ends", end).query(Boolean.class).single();
    }

    public void saveSlot(boolean creating, UUID slotId, SlotDraft input) {
        String sql = creating ? """
                INSERT INTO training_slot (id, kind, category, instructor_id, vehicle_id, starts_at, ends_at, capacity)
                VALUES (:id, :kind, :category, :instructor, :vehicle, :starts, :ends, :capacity)
                """ : """
                UPDATE training_slot SET kind = :kind, category = :category, instructor_id = :instructor,
                    vehicle_id = :vehicle, starts_at = :starts, ends_at = :ends, capacity = :capacity, version = version + 1
                WHERE id = :id
                """;
        jdbc.sql(sql).param("id", slotId).param("kind", input.kind().name()).param("category", input.category())
                .param("instructor", input.instructorId()).param("vehicle", input.vehicleId())
                .param("starts", input.startsAt()).param("ends", input.endsAt()).param("capacity", input.capacity()).update();
    }

    public void updateSlotStatus(UUID id, SlotStatus status, String reason) {
        jdbc.sql("UPDATE training_slot SET status = :status, cancel_reason = :reason, version = version + 1 WHERE id = :id")
                .param("id", id).param("status", status.name())
                .param("reason", reason).update();
    }

    public void updateActiveBookings(UUID id, SlotStatus status, String reason) {
        jdbc.sql("""
                UPDATE training_booking SET status = :status, closed_at = now(), cancel_reason = :reason
                WHERE slot_id = :id AND status = 'ACTIVE'
                """).param("status", status.name()).param("id", id).param("reason", reason).update();
    }

    public Optional<BookingEligibility> findEnrollment(UUID studentId) {
        return jdbc.sql("""
                SELECT number, category, practice_limit_minutes FROM student_enrollment WHERE student_id = :student
                """).param("student", studentId).query(BookingEligibility.class).optional();
    }

    public List<TrainingSlotResponse> findAvailableSlots(String category, long number) {
        return jdbc.sql(SLOTS + """
                JOIN training_categories c ON c.code = s.category
                WHERE s.kind = 'PRACTICE' AND s.status = 'PUBLISHED' AND s.starts_at > now()
                    AND s.category = :category AND c.active AND i.active AND v.active
                    AND EXISTS (SELECT 1 FROM training_resource_category WHERE resource_id = i.id AND category_code = s.category)
                    AND EXISTS (SELECT 1 FROM training_resource_category WHERE resource_id = v.id AND category_code = s.category)
                    AND s.capacity > (SELECT count(*) FROM training_booking WHERE slot_id = s.id AND status = 'ACTIVE')
                    AND NOT EXISTS (SELECT 1 FROM training_booking WHERE slot_id = s.id AND status = 'ACTIVE'
                        AND enrollment_number = :number)
                ORDER BY s.starts_at, s.id LIMIT 100
                """).param("category", category).param("number", number).query(TrainingSlotResponse.class).list();
    }

    public List<TrainingBookingResponse> findBookings(long number) {
        return jdbc.sql("""
                SELECT b.id, b.slot_id, b.status, s.starts_at, s.ends_at, s.category, b.cancel_reason,
                    i.name AS instructor, v.name AS vehicle
                FROM training_booking b JOIN training_slot s ON s.id = b.slot_id
                LEFT JOIN training_resource i ON i.id = s.instructor_id
                LEFT JOIN training_resource v ON v.id = s.vehicle_id
                WHERE b.enrollment_number = :number ORDER BY b.booked_at DESC, b.id
                """).param("number", number).query(TrainingBookingResponse.class).list();
    }

    public Optional<UUID> findPreviousBooking(UUID requestId, UUID slotId, long number) {
        return jdbc.sql("""
                SELECT id FROM training_booking WHERE id = :id AND slot_id = :slot AND enrollment_number = :number
                """).param("id", requestId).param("slot", slotId).param("number", number).query(UUID.class).optional();
    }

    public boolean hasStudentAvailability(int duration, int budget, OffsetDateTime start, OffsetDateTime end, long number) {
        return jdbc.sql("""
                SELECT COALESCE(sum(extract(epoch FROM (s.ends_at - s.starts_at)) / 60), 0) + :duration <= :budget
                    AND NOT COALESCE(bool_or(b.status = 'ACTIVE' AND s.starts_at < :ends AND s.ends_at > :starts), false)
                FROM training_booking b JOIN training_slot s ON s.id = b.slot_id
                WHERE b.enrollment_number = :number AND b.status IN ('ACTIVE', 'COMPLETED')
                """).param("duration", duration).param("budget", budget)
                .param("starts", start).param("ends", end)
                .param("number", number).query(Boolean.class).single();
    }

    public int insertBooking(UUID requestId, UUID slotId, long number) {
        return jdbc.sql("""
                INSERT INTO training_booking (id, slot_id, enrollment_number) VALUES (:id, :slot, :number)
                ON CONFLICT DO NOTHING
                """).param("id", requestId).param("slot", slotId).param("number", number).update();
    }

    public Optional<UUID> findBookedSlot(UUID bookingId, long number) {
        return jdbc.sql("""
                SELECT slot_id FROM training_booking WHERE id = :id AND enrollment_number = :number
                """).param("id", bookingId).param("number", number).query(UUID.class).optional();
    }

    public String readBookingStatus(UUID bookingId) {
        return jdbc.sql("SELECT status FROM training_booking WHERE id = :id")
                .param("id", bookingId).query(String.class).single();
    }

    public void cancelBooking(UUID bookingId) {
        jdbc.sql("UPDATE training_booking SET status = 'CANCELLED', closed_at = now() WHERE id = :id")
                .param("id", bookingId).update();
    }

    public Optional<BookingEligibility> lockEnrollment(UUID student) {
        return jdbc.sql("""
                SELECT e.number, e.category, e.practice_limit_minutes FROM student_enrollment e
                JOIN account a ON a.id = e.student_id WHERE e.student_id = :student AND a.role = 'STUDENT' AND NOT a.blocked
                FOR UPDATE OF e FOR SHARE OF a
                """).param("student", student).query(BookingEligibility.class).optional();
    }

    public Optional<UUID> lockSlot(UUID id) {
        return jdbc.sql("SELECT id FROM training_slot WHERE id = :id FOR UPDATE").param("id", id).query(UUID.class).optional();
    }

    public TrainingSlotResponse readSlot(UUID id) {
        return jdbc.sql(SLOTS + " WHERE s.id = :id").param("id", id).query(TrainingSlotResponse.class).single();
    }

    public List<UUID> lockResources(UUID instructor, UUID vehicle) {
        return jdbc.sql("""
                    SELECT id FROM training_resource WHERE id IN (:instructor, :vehicle) ORDER BY id FOR UPDATE
                    """).param("instructor", instructor).param("vehicle", vehicle).query(UUID.class).list();
    }

    public int countCompatibleResources(String category, UUID instructor, UUID vehicle) {
        return jdbc.sql("""
                    SELECT count(*)::int FROM training_resource r JOIN training_resource_category rc ON rc.resource_id = r.id
                    WHERE r.active AND rc.category_code = :category
                        AND ((r.id = :instructor AND r.kind = 'INSTRUCTOR') OR (r.id = :vehicle AND r.kind = 'VEHICLE'))
                    """).param("category", category).param("instructor", instructor).param("vehicle", vehicle)
                    .query(Integer.class).single();
    }

    public Optional<String> lockActiveCategory(String category) {
        return jdbc.sql("SELECT code FROM training_categories WHERE code = :category AND active FOR SHARE")
                .param("category", category).query(String.class).optional();
    }
}
