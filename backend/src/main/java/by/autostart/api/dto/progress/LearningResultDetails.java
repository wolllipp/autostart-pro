package by.autostart.api.dto.progress;

import java.time.LocalDate;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record LearningResultDetails(@NotNull LocalDate occurredOn, @NotNull Boolean passed,
        @Size(max = 500) String note) {}
