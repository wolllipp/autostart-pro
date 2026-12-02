package by.autostart.api.controller;

import by.autostart.api.dto.payment.PaymentLedgerResponse;
import by.autostart.api.dto.payment.PaymentRequest;
import by.autostart.api.dto.payment.TuitionRequest;
import by.autostart.api.security.SessionPrincipal;
import by.autostart.api.service.PaymentService;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
class PaymentController {
    private static final String MANAGER = "/api/v1/manager/payments/{number}";
    private final PaymentService payments;

    PaymentController(PaymentService payments) {
        this.payments = payments;
    }

    @GetMapping("/api/v1/student/payments")
    ResponseEntity<PaymentLedgerResponse> own(@AuthenticationPrincipal SessionPrincipal actor) {
        return payments.own(actor.profile().id()).map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.noContent().build());
    }

    @GetMapping(MANAGER)
    PaymentLedgerResponse ledger(@PathVariable long number) {
        return payments.ledger(number);
    }

    @PutMapping(MANAGER + "/tuition")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void tuition(@PathVariable long number, @Valid @RequestBody TuitionRequest input) {
        payments.tuition(number, input);
    }

    @PostMapping(MANAGER)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void receive(@PathVariable long number, @Valid @RequestBody PaymentRequest input,
            @AuthenticationPrincipal SessionPrincipal actor) {
        payments.receive(number, actor.profile().id(), input);
    }
}
