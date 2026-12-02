package by.autostart.api.dto.catalog;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.List;

public record ResourceDetailsRequest(@NotBlank @Size(max = 32) String code, @NotBlank @Size(max = 120) String name,
        @NotNull @Size(min = 1, max = 10) List<@NotNull @Pattern(regexp = "[A-Z0-9]{1,8}") String> categories) {}
