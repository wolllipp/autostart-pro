package by.autostart.api.service;

import by.autostart.api.dto.payment.PaymentEntryResponse;
import by.autostart.api.dto.payment.PaymentLedgerResponse;
import by.autostart.api.dto.payment.PaymentRequest;
import by.autostart.api.dto.payment.TuitionRequest;
import by.autostart.api.exception.DomainException;
import by.autostart.api.exception.DomainException.Kind;
import by.autostart.api.repository.PaymentRepository;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PaymentService {
    private static final ZoneId MINSK = ZoneId.of("Europe/Minsk");

    private final PaymentRepository repository;

    public PaymentService(PaymentRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    public Optional<PaymentLedgerResponse> own(UUID owner) {
        return repository.findCard(owner).map(number -> read(number, false));
    }

    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    public PaymentLedgerResponse ledger(long number) {
        return read(number, true);
    }

    @Transactional
    public void tuition(long number, TuitionRequest input) {
        Integer tuition = tuition(number, true);
        if (Objects.equals(tuition, input.amountMinor())) return;
        if (!Objects.equals(tuition, input.previousMinor()) || input.amountMinor() < repository.sumPaid(number)) {
            throw new DomainException(Kind.CONFLICT);
        }
        repository.updateTuition(number, input.amountMinor());
    }

    @Transactional
    public void receive(long number, UUID actor, PaymentRequest input) {
        Integer tuition = tuition(number, true);
        var existing = repository.findEntry(number, input.requestId());
        if (existing.isPresent()) {
            requireSamePayment(existing.get(), input);
            return;
        }

        if (input.receivedOn().isAfter(LocalDate.now(MINSK))) throw new DomainException(Kind.UNPROCESSABLE_ENTITY);
        if (tuition == null || input.amountMinor() > tuition - repository.sumPaid(number)) {
            throw new DomainException(Kind.CONFLICT);
        }
        if (repository.insertPayment(number, actor, input) == 0) throw new DomainException(Kind.CONFLICT);
    }

    private PaymentLedgerResponse read(long number, boolean manager) {
        Integer tuition = tuition(number, false);
        var entries = repository.findEntries(number, manager);
        int paid = entries.stream().mapToInt(PaymentEntryResponse::amountMinor).sum();
        return new PaymentLedgerResponse(tuition, paid, tuition == null ? null : tuition - paid, entries);
    }

    private Integer tuition(long number, boolean lock) {
        return repository.findTuition(number, lock)
                .orElseThrow(() -> new DomainException(Kind.NOT_FOUND)).tuitionMinor();
    }

    private void requireSamePayment(PaymentEntryResponse entry, PaymentRequest input) {
        if (entry.amountMinor() != input.amountMinor() || !entry.receivedOn().equals(input.receivedOn())) {
            throw new DomainException(Kind.CONFLICT);
        }
    }
}
