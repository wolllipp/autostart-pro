package by.autostart.api.dto.schedule;

import java.time.OffsetDateTime;
import java.util.UUID;

public record TrainingBookingResponse(UUID id, UUID slotId, String status, OffsetDateTime startsAt, OffsetDateTime endsAt,
        String category, String instructor, String vehicle, String cancelReason) {}
