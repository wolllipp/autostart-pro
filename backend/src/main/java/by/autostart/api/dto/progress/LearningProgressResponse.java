package by.autostart.api.dto.progress;

import java.util.List;

public record LearningProgressResponse(long number, String category, int practiceLimitMinutes,
        int completedMinutes, int plannedMinutes, List<LearningResultResponse> results) {}
