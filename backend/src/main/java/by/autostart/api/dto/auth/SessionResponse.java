package by.autostart.api.dto.auth;

import java.time.OffsetDateTime;

public record SessionResponse(String accessToken, OffsetDateTime expiresAt) {}
