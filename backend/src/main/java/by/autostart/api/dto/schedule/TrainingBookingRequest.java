package by.autostart.api.dto.schedule;

import jakarta.validation.constraints.NotNull;

import java.util.UUID;

import org.springframework.web.bind.annotation.*;

public record TrainingBookingRequest(@NotNull UUID requestId) {}
