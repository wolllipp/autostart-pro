package by.autostart.api.dto.catalog;

import java.util.List;

public record ResourceDirectoryResponse(List<TrainingResourceResponse> entries, List<ResourceCategoryResponse> categories) {}
