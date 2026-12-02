package by.autostart.api.dto.schedule;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import org.springframework.web.bind.annotation.*;

public record SlotEditRequest(@NotNull @Valid SlotDetailsRequest details, @NotNull @Min(0) Integer version) {}
