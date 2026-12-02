package by.autostart.api.dto.schedule;

import by.autostart.api.model.SlotKind;
import by.autostart.api.model.SlotStatus;

import java.time.OffsetDateTime;
import java.util.UUID;

public record TrainingSlotResponse(UUID id, SlotKind kind, SlotStatus status, String category, UUID instructorId, UUID vehicleId,
        String instructor, String vehicle, OffsetDateTime startsAt, OffsetDateTime endsAt,
        int capacity, int booked, String cancelReason, int version) {}
