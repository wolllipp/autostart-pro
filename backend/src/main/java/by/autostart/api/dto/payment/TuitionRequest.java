package by.autostart.api.dto.payment;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record TuitionRequest(@NotNull @Min(0) @Max(100000000) Integer amountMinor,
        @Min(0) @Max(100000000) Integer previousMinor) {}
