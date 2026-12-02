package by.autostart.api.dto.schedule;

import java.util.List;

public record StudentScheduleResponse(String category, List<TrainingSlotResponse> available, List<TrainingBookingResponse> bookings) {}
