package by.autostart.api.model;

import java.time.OffsetDateTime;
import java.util.UUID;

public record SlotDraft(SlotKind kind, String category, UUID instructorId, UUID vehicleId,
        OffsetDateTime startsAt, OffsetDateTime endsAt, int capacity) {}
