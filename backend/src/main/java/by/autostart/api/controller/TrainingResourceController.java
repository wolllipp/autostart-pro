package by.autostart.api.controller;

import by.autostart.api.dto.catalog.PublicTrainingResourceResponse;
import by.autostart.api.dto.catalog.ResourceAvailabilityRequest;
import by.autostart.api.dto.catalog.ResourceDetailsRequest;
import by.autostart.api.dto.catalog.ResourceDirectoryResponse;
import by.autostart.api.dto.catalog.ResourceEditRequest;
import by.autostart.api.dto.catalog.TrainingResourceResponse;
import by.autostart.api.model.ResourceKind;
import by.autostart.api.service.TrainingResourceService;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
class TrainingResourceController {
    private static final String MANAGER = "/api/v1/manager/resources/{kind}";

    private final TrainingResourceService resources;

    TrainingResourceController(TrainingResourceService resources) {
        this.resources = resources;
    }

    @GetMapping("/api/v1/resources/{kind}")
    List<PublicTrainingResourceResponse> publicList(@PathVariable ResourceKind kind,
            @RequestParam(defaultValue = "0") @Min(0) int offset,
            @RequestParam(defaultValue = "25") @Min(1) @Max(100) int limit) {
        return resources.publicList(kind, offset, limit);
    }

    @GetMapping(MANAGER)
    ResourceDirectoryResponse directory(@PathVariable ResourceKind kind,
            @RequestParam(defaultValue = "") @Size(max = 120) String search,
            @RequestParam(defaultValue = "0") @Min(0) int offset,
            @RequestParam(defaultValue = "25") @Min(1) @Max(100) int limit) {
        return resources.directory(kind, search, offset, limit);
    }

    @PostMapping(MANAGER)
    @ResponseStatus(HttpStatus.CREATED)
    TrainingResourceResponse create(@PathVariable ResourceKind kind, @Valid @RequestBody ResourceDetailsRequest input) {
        return resources.save(kind, null, null, input);
    }

    @PutMapping(MANAGER + "/{id}")
    TrainingResourceResponse edit(@PathVariable ResourceKind kind, @PathVariable UUID id,
            @Valid @RequestBody ResourceEditRequest input) {
        return resources.save(kind, id, input.version(), input.details());
    }

    @PatchMapping(MANAGER + "/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void availability(@PathVariable ResourceKind kind, @PathVariable UUID id,
            @Valid @RequestBody ResourceAvailabilityRequest input) {
        resources.availability(kind, id, input.version(), input.active());
    }
}
