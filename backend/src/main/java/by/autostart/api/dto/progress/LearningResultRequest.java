package by.autostart.api.dto.progress;

import by.autostart.api.model.LearningResultKind;
import java.util.UUID;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;

public record LearningResultRequest(@NotNull UUID requestId, @NotNull LearningResultKind kind,
        @Valid @NotNull LearningResultDetails details) {}
