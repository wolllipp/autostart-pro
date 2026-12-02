package by.autostart.api.security;

import by.autostart.api.dto.auth.ProfileResponse;

public record SessionPrincipal(ProfileResponse profile, String tokenHash) {}
