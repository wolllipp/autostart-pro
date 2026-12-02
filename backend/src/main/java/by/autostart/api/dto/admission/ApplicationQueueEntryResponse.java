package by.autostart.api.dto.admission;

import by.autostart.api.model.ApplicationStatus;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

public record ApplicationQueueEntryResponse(UUID id, String category, String name, String phone, String email, OffsetDateTime submittedAt,
        ApplicationStatus status, String managerComment, String processedBy, OffsetDateTime processedAt, int version, Long enrollmentNumber) {
    public List<ApplicationStatus> getAllowedStatuses() {
        return status.next();
    }
}
