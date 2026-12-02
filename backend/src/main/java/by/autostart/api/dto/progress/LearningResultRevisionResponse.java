package by.autostart.api.dto.progress;

import java.time.LocalDate;
import java.time.OffsetDateTime;

public record LearningResultRevisionResponse(int version, LocalDate occurredOn, boolean passed,
        String note, String author, OffsetDateTime recordedAt) {}
