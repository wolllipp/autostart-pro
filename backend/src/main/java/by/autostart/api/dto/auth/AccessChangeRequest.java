package by.autostart.api.dto.auth;

import by.autostart.api.model.AccountRole;

import jakarta.validation.constraints.NotNull;

public record AccessChangeRequest(@NotNull AccountRole role, @NotNull Boolean blocked) {}
