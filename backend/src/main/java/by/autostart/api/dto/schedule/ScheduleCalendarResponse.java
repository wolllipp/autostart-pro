package by.autostart.api.dto.schedule;

import java.util.List;

public record ScheduleCalendarResponse(List<TrainingSlotResponse> slots, List<ScheduleResourceResponse> resources, List<String> categories) {}
