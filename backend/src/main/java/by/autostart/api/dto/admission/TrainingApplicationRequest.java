package by.autostart.api.dto.admission;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.UUID;

public record TrainingApplicationRequest(
        @NotNull UUID requestId,
        @NotBlank @Pattern(regexp = "[A-Z0-9]{1,8}") String category,
        @NotBlank @Size(min = 2, max = 80) String name,
        @NotBlank @Size(max = 24) @Pattern(regexp = "[+0-9 ()-]+") String phone,
        @Email @Size(max = 254) String email) {}
