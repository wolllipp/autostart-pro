package by.autostart.api.dto.schedule;

import java.util.UUID;

public record ScheduleResourceResponse(UUID id, String kind, String name, String category) {}
