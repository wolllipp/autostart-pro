package by.autostart.api.controller;

import by.autostart.api.dto.schedule.ScheduleCalendarResponse;
import by.autostart.api.dto.schedule.SlotDetailsRequest;
import by.autostart.api.dto.schedule.SlotEditRequest;
import by.autostart.api.dto.schedule.SlotTransitionRequest;
import by.autostart.api.dto.schedule.StudentScheduleResponse;
import by.autostart.api.dto.schedule.TrainingBookingRequest;
import by.autostart.api.security.SessionPrincipal;
import by.autostart.api.service.TrainingScheduleService;

import jakarta.validation.Valid;

import java.time.OffsetDateTime;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
class ScheduleController {
    private static final String MANAGER = "/api/v1/manager/schedule";
    private static final String STUDENT = "/api/v1/student/schedule";

    private final TrainingScheduleService schedule;

    ScheduleController(TrainingScheduleService schedule) {
        this.schedule = schedule;
    }

    @GetMapping(MANAGER)
    ScheduleCalendarResponse calendar(@RequestParam OffsetDateTime from, @RequestParam OffsetDateTime to) {
        if (!to.isAfter(from) || to.isAfter(from.plusDays(31))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        }
        return schedule.calendar(from, to);
    }

    @PostMapping(MANAGER)
    @ResponseStatus(HttpStatus.CREATED)
    UUID create(@Valid @RequestBody SlotDetailsRequest details) {
        return schedule.save(null, null, details);
    }

    @PutMapping(MANAGER + "/{id}")
    UUID edit(@PathVariable UUID id, @Valid @RequestBody SlotEditRequest input) {
        return schedule.save(id, input.version(), input.details());
    }

    @PatchMapping(MANAGER + "/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void transition(@PathVariable UUID id, @Valid @RequestBody SlotTransitionRequest input) {
        schedule.transition(id, input.version(), input.status(), input.reason());
    }

    @GetMapping(STUDENT)
    StudentScheduleResponse student(@AuthenticationPrincipal SessionPrincipal actor) {
        return schedule.student(actor.profile().id());
    }

    @PostMapping(STUDENT + "/{slotId}/bookings")
    UUID book(@PathVariable UUID slotId, @Valid @RequestBody TrainingBookingRequest input,
            @AuthenticationPrincipal SessionPrincipal actor) {
        return schedule.book(actor.profile().id(), slotId, input.requestId());
    }

    @DeleteMapping(STUDENT + "/bookings/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void cancel(@PathVariable UUID id, @AuthenticationPrincipal SessionPrincipal actor) {
        schedule.cancel(actor.profile().id(), id);
    }
}
