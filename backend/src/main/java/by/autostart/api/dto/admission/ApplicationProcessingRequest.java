package by.autostart.api.dto.admission;

import by.autostart.api.model.ApplicationStatus;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ApplicationProcessingRequest(@NotNull @Min(0) Integer version, @NotNull ApplicationStatus status,
        @Size(max = 1000) String comment) {}
