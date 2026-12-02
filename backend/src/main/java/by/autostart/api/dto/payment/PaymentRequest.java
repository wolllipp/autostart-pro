package by.autostart.api.dto.payment;

import java.time.LocalDate;
import java.util.UUID;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record PaymentRequest(@NotNull UUID requestId, @NotNull @Min(1) @Max(100000000) Integer amountMinor,
        @NotNull LocalDate receivedOn) {}
