package by.autostart.api.dto.payment;

import java.util.UUID;

public record InstructorLoadResponse(UUID id, String instructor, long minutes, long lessons) {}
