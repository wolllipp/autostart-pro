package by.autostart.api.controller;

import by.autostart.api.dto.progress.*;
import by.autostart.api.security.SessionPrincipal;
import by.autostart.api.service.LearningProgressService;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
class LearningProgressController {
    private static final String MANAGER = "/api/v1/manager/progress";
    private final LearningProgressService progress;

    LearningProgressController(LearningProgressService progress) {
        this.progress = progress;
    }

    @GetMapping("/api/v1/student/progress")
    ResponseEntity<LearningProgressResponse> own(@AuthenticationPrincipal SessionPrincipal actor) {
        return progress.own(actor.profile().id()).map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.noContent().build());
    }

    @GetMapping(MANAGER)
    List<ProgressStudentResponse> students(@RequestParam(defaultValue = "") @Size(max = 254) String search,
            @RequestParam(defaultValue = "0") @Min(0) int offset,
            @RequestParam(defaultValue = "25") @Min(1) @Max(100) int limit) {
        return progress.students(search, offset, limit);
    }

    @GetMapping(MANAGER + "/{number}")
    LearningProgressResponse progress(@PathVariable long number) {
        return progress.progress(number);
    }

    @PostMapping(MANAGER + "/{number}/results")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void add(@PathVariable long number, @Valid @RequestBody LearningResultRequest input,
            @AuthenticationPrincipal SessionPrincipal actor) {
        progress.add(number, actor.profile().id(), input);
    }

    @GetMapping(MANAGER + "/{number}/results/{id}")
    List<LearningResultRevisionResponse> history(@PathVariable long number, @PathVariable UUID id) {
        return progress.history(number, id);
    }

    @PutMapping(MANAGER + "/{number}/results/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void correct(@PathVariable long number, @PathVariable UUID id, @Valid @RequestBody LearningResultCorrection input,
            @AuthenticationPrincipal SessionPrincipal actor) {
        progress.correct(number, id, actor.profile().id(), input);
    }
}
