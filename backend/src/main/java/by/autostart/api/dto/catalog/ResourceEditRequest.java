package by.autostart.api.dto.catalog;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record ResourceEditRequest(@NotNull @Valid ResourceDetailsRequest details, @NotNull @Min(0) Integer version) {}
