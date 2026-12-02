package by.autostart.api.dto.progress;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record LearningResultCorrection(@NotNull @Min(1) Integer version,
        @Valid @NotNull LearningResultDetails details) {}
