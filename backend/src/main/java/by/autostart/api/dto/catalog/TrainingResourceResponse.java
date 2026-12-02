package by.autostart.api.dto.catalog;

import java.util.List;
import java.util.UUID;

public record TrainingResourceResponse(UUID id, String code, String name, boolean active, int version, List<String> categories) {}
