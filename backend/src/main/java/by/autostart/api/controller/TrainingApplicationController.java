package by.autostart.api.controller;

import by.autostart.api.dto.admission.ApplicationProcessingRequest;
import by.autostart.api.dto.admission.ApplicationQueueEntryResponse;
import by.autostart.api.dto.admission.StudentEnrollmentRequest;
import by.autostart.api.dto.admission.StudentEnrollmentResponse;
import by.autostart.api.dto.admission.TrainingApplicationRequest;
import by.autostart.api.dto.admission.TrainingCategoryResponse;
import by.autostart.api.model.ApplicationStatus;
import by.autostart.api.security.SessionPrincipal;
import by.autostart.api.service.TrainingApplicationService;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
class TrainingApplicationController {

    private final TrainingApplicationService applications;

    TrainingApplicationController(TrainingApplicationService applications) {
        this.applications = applications;
    }

    @GetMapping("/api/v1/categories")
    List<TrainingCategoryResponse> categories() {
        return applications.categories();
    }

    @PostMapping("/api/v1/applications")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void submit(@Valid @RequestBody TrainingApplicationRequest input) {
        applications.submit(input.requestId(), input.category(), input.name(), input.phone(), input.email());
    }

    @GetMapping("/api/v1/manager/applications")
    List<ApplicationQueueEntryResponse> queue(@RequestParam(defaultValue = "0") @Min(0) int offset,
            @RequestParam(defaultValue = "25") @Min(1) @Max(100) int limit,
            @RequestParam(required = false) ApplicationStatus status) {
        return applications.queue(offset, limit, status);
    }

    @PatchMapping("/api/v1/manager/applications/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void process(@PathVariable UUID id, @Valid @RequestBody ApplicationProcessingRequest input,
            @AuthenticationPrincipal SessionPrincipal actor) {
        applications.process(id, input.version(), input.status(), input.comment(), actor.profile().id());
    }

    @PostMapping("/api/v1/manager/applications/{id}/enrollment")
    StudentEnrollmentResponse enroll(@PathVariable UUID id, @Valid @RequestBody StudentEnrollmentRequest input,
            @AuthenticationPrincipal SessionPrincipal actor) {
        return applications.enroll(id, input.email(), actor.profile().id());
    }

    @GetMapping("/api/v1/student/enrollment")
    ResponseEntity<StudentEnrollmentResponse> myEnrollment(
            @AuthenticationPrincipal SessionPrincipal actor) {
        return applications.myEnrollment(actor.profile().id())
                .map(ResponseEntity::ok).orElseGet(() -> ResponseEntity.noContent().build());
    }
}
