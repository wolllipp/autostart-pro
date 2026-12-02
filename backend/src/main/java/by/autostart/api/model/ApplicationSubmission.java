package by.autostart.api.model;

import java.time.OffsetDateTime;
import java.util.UUID;

public record ApplicationSubmission(UUID id, String category, String name, String phone, String email, OffsetDateTime submittedAt) {}
