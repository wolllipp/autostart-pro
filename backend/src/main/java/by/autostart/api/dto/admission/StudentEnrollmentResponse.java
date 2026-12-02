package by.autostart.api.dto.admission;

import java.time.OffsetDateTime;

public record StudentEnrollmentResponse(long number, String category, OffsetDateTime enrolledAt) {}
