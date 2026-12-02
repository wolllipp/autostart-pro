package by.autostart.api.service;

import by.autostart.api.dto.schedule.ScheduleCalendarResponse;
import by.autostart.api.dto.schedule.SlotDetailsRequest;
import by.autostart.api.dto.schedule.StudentScheduleResponse;
import by.autostart.api.dto.schedule.TrainingSlotResponse;
import by.autostart.api.exception.DomainException;
import by.autostart.api.model.BookingEligibility;
import by.autostart.api.model.SlotDraft;
import by.autostart.api.model.SlotKind;
import by.autostart.api.model.SlotStatus;
import by.autostart.api.repository.TrainingScheduleRepository;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TrainingScheduleService {
    private final TrainingScheduleRepository repository;

    public TrainingScheduleService(TrainingScheduleRepository repository) {
        this.repository = repository;
    }

    public ScheduleCalendarResponse calendar(OffsetDateTime from, OffsetDateTime to) {
        var slots = repository.findCalendar(from, to);
        var resources = repository.findAvailableResources();
        var categories = repository.findAvailableCategories();
        return new ScheduleCalendarResponse(slots, resources, categories);
    }

    @Transactional
    public UUID save(UUID id, Integer version, SlotDetailsRequest input) {
        UUID slotId = id == null ? UUID.randomUUID() : id;
        if (id != null) {
            var slot = lockSlot(id);
            if (slot.version() != version || slot.status() != SlotStatus.PUBLISHED || slot.booked() > 0
                    || !slot.startsAt().isAfter(OffsetDateTime.now())) throw conflict();
        }
        if (!input.startsAt().isAfter(OffsetDateTime.now())) {
            throw new DomainException(DomainException.Kind.UNPROCESSABLE_ENTITY);
        }

        OffsetDateTime end = input.startsAt().plusMinutes(input.durationMinutes());
        validateResources(input.kind(), input.category(), input.instructorId(), input.vehicleId());
        if (input.kind() == SlotKind.PRACTICE && repository.hasResourceOverlap(slotId, input.instructorId(), input.vehicleId(), input.startsAt(), end)) throw conflict();

        repository.saveSlot(id == null, slotId, new SlotDraft(input.kind(), input.category(),
                input.instructorId(), input.vehicleId(), input.startsAt(), end, input.capacity()));
        return slotId;
    }

    @Transactional
    public void transition(UUID id, int version, SlotStatus status, String reason) {
        var slot = lockSlot(id);
        if (slot.version() != version || slot.status() != SlotStatus.PUBLISHED) throw conflict();
        if (status == SlotStatus.PUBLISHED || (status == SlotStatus.CANCELLED && (reason == null || reason.isBlank()))) {
            throw new DomainException(DomainException.Kind.UNPROCESSABLE_ENTITY);
        }
        if (status == SlotStatus.COMPLETED && slot.endsAt().isAfter(OffsetDateTime.now())) throw conflict();

        String cancelReason = status == SlotStatus.CANCELLED ? reason.strip() : null;
        repository.updateSlotStatus(id, status, cancelReason);
        repository.updateActiveBookings(id, status, cancelReason);
    }

    public StudentScheduleResponse student(UUID studentId) {
        var enrollment = repository.findEnrollment(studentId);
        if (enrollment.isEmpty()) return new StudentScheduleResponse(null, List.of(), List.of());

        var profile = enrollment.get();
        var available = repository.findAvailableSlots(profile.category(), profile.number());
        var bookings = repository.findBookings(profile.number());
        return new StudentScheduleResponse(profile.category(), available, bookings);
    }

    @Transactional
    public UUID book(UUID studentId, UUID slotId, UUID requestId) {
        var enrollment = lockEnrollment(studentId);
        var previous = repository.findPreviousBooking(requestId, slotId, enrollment.number());
        if (previous.isPresent()) return previous.get();

        var slot = lockSlot(slotId);
        if (slot.status() != SlotStatus.PUBLISHED || slot.kind() != SlotKind.PRACTICE
                || !slot.startsAt().isAfter(OffsetDateTime.now()) || !slot.category().equals(enrollment.category())
                || slot.booked() >= slot.capacity()) throw conflict();

        validateResources(slot.kind(), slot.category(), slot.instructorId(), slot.vehicleId());
        int duration = (int) java.time.Duration.between(slot.startsAt(), slot.endsAt()).toMinutes();
        var allowed = repository.hasStudentAvailability(duration, enrollment.practiceLimitMinutes(), slot.startsAt(), slot.endsAt(), enrollment.number());
        if (!allowed) throw conflict();

        int inserted = repository.insertBooking(requestId, slotId, enrollment.number());
        if (inserted == 0) throw conflict();
        return requestId;
    }

    @Transactional
    public void cancel(UUID studentId, UUID bookingId) {
        var enrollment = lockEnrollment(studentId);
        var booking = repository.findBookedSlot(bookingId, enrollment.number())
                .orElseThrow(() -> new DomainException(DomainException.Kind.NOT_FOUND));
        var slot = lockSlot(booking);
        String status = repository.readBookingStatus(bookingId);
        if ("CANCELLED".equals(status)) return;
        if (!"ACTIVE".equals(status) || !slot.startsAt().isAfter(OffsetDateTime.now())) throw conflict();
        repository.cancelBooking(bookingId);
    }

    private BookingEligibility lockEnrollment(UUID student) {
        return repository.lockEnrollment(student)
                .orElseThrow(TrainingScheduleService::conflict);
    }

    private TrainingSlotResponse lockSlot(UUID id) {
        repository.lockSlot(id)
                .orElseThrow(() -> new DomainException(DomainException.Kind.NOT_FOUND));
        return repository.readSlot(id);
    }

    private void validateResources(SlotKind kind, String category, UUID instructor, UUID vehicle) {
        var invalid = new DomainException(DomainException.Kind.UNPROCESSABLE_ENTITY);
        if (kind == SlotKind.THEORY && (instructor != null || vehicle != null)) throw invalid;
        if (kind == SlotKind.PRACTICE && (instructor == null || vehicle == null || instructor.equals(vehicle))) throw invalid;
        if (kind == SlotKind.PRACTICE) {
            var locked = repository.lockResources(instructor, vehicle);
            if (locked.size() != 2) throw invalid;
            Integer matching = repository.countCompatibleResources(category, instructor, vehicle);
            if (matching != 2) throw invalid;
        }
        if (repository.lockActiveCategory(category).isEmpty()) throw invalid;
    }

    private static DomainException conflict() {
        return new DomainException(DomainException.Kind.CONFLICT);
    }
}
