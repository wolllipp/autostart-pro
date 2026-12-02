package by.autostart.api.model;

import java.util.UUID;

public record AccountCredentials(UUID id, String passwordHash, boolean blocked) {}
