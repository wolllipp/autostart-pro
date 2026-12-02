package by.autostart.api.dto.progress;

import by.autostart.api.model.LearningResultKind;
import java.time.LocalDate;
import java.util.UUID;

public record LearningResultResponse(UUID id, LearningResultKind kind, int version,
        LocalDate occurredOn, boolean passed, String note) {}
