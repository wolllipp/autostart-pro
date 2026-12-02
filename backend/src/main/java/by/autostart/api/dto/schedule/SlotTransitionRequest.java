package by.autostart.api.dto.schedule;

import by.autostart.api.model.SlotStatus;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import org.springframework.web.bind.annotation.*;

public record SlotTransitionRequest(@NotNull SlotStatus status, @NotNull @Min(0) Integer version,
        @Size(max = 500) String reason) {}
