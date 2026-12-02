package by.autostart.api.dto.payment;

import java.util.List;

public record DashboardResponse(long revenueMinor, List<CategoryCountResponse> categories,
        List<InstructorLoadResponse> instructors, List<ExamCountsResponse> exams) {}
