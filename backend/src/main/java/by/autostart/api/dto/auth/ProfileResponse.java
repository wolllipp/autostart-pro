package by.autostart.api.dto.auth;

import by.autostart.api.model.AccountRole;

import java.util.UUID;

public record ProfileResponse(UUID id, String email, String displayName, AccountRole role) {}
