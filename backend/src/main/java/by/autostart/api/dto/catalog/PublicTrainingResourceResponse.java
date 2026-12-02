package by.autostart.api.dto.catalog;

import java.util.List;
import java.util.UUID;

public record PublicTrainingResourceResponse(UUID id, String name, List<String> categories) {}
