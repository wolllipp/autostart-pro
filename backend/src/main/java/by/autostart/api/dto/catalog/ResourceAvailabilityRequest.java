package by.autostart.api.dto.catalog;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record ResourceAvailabilityRequest(@NotNull Boolean active, @NotNull @Min(0) Integer version) {}
