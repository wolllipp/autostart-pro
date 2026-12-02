package by.autostart.api.dto.payment;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;

public record PaymentEntryResponse(UUID id, int amountMinor, LocalDate receivedOn,
        OffsetDateTime recordedAt, String recordedBy) {}
