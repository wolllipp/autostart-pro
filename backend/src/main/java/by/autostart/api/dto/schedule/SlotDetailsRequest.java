package by.autostart.api.dto.schedule;

import by.autostart.api.model.SlotKind;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

import java.time.OffsetDateTime;
import java.util.UUID;

import org.springframework.web.bind.annotation.*;

public record SlotDetailsRequest(@NotNull SlotKind kind, @NotNull @Pattern(regexp = "[A-Z0-9]{1,8}") String category,
        UUID instructorId, UUID vehicleId, @NotNull OffsetDateTime startsAt,
        @NotNull @Min(15) @Max(480) Integer durationMinutes, @NotNull @Min(1) @Max(100) Integer capacity) {}
