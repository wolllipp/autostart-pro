package by.autostart.api.dto.admission;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record StudentEnrollmentRequest(@NotBlank @Email @Size(max = 254) String email) {}
