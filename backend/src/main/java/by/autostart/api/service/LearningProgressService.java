package by.autostart.api.service;

import by.autostart.api.dto.progress.*;
import by.autostart.api.exception.DomainException;
import by.autostart.api.exception.DomainException.Kind;
import by.autostart.api.repository.LearningProgressRepository;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class LearningProgressService {
    private static final ZoneId MINSK = ZoneId.of("Europe/Minsk");

    private final LearningProgressRepository repository;

    public LearningProgressService(LearningProgressRepository repository) {
        this.repository = repository;
    }

    public List<ProgressStudentResponse> students(String search, int offset, int limit) {
        return repository.findStudents(search.strip().toLowerCase(Locale.ROOT), offset, limit);
    }

    @Transactional(readOnly = true)
    public Optional<LearningProgressResponse> own(UUID account) {
        return repository.findEnrollment(account).map(this::progress);
    }

    @Transactional(readOnly = true)
    public LearningProgressResponse progress(long number) {
        var summary = repository.findPracticeSummary(number).orElseThrow(() -> new DomainException(Kind.NOT_FOUND));
        return new LearningProgressResponse(number, summary.category(), summary.practiceLimitMinutes(),
                summary.completedMinutes(), summary.plannedMinutes(), repository.findResults(number));
    }

    public List<LearningResultRevisionResponse> history(long number, UUID id) {
        var revisions = repository.findHistory(number, id);
        if (revisions.isEmpty()) throw new DomainException(Kind.NOT_FOUND);
        return revisions;
    }

    @Transactional
    public void add(long number, UUID author, LearningResultRequest input) {
        var details = input.details();
        String note = validate(details);
        UUID id = input.requestId();
        if (repository.insertResult(number, id, input.kind()) == 1) {
            repository.insertRevision(id, 1, author, details, note);
            return;
        }

        var original = repository.findOriginal(number, id);
        if (original.isPresent()) {
            var result = original.get();
            if (result.kind() == input.kind() && result.occurredOn().equals(details.occurredOn())
                    && result.passed() == details.passed() && result.note().equals(note)) return;
        } else if (repository.findPracticeSummary(number).isEmpty()) {
            throw new DomainException(Kind.NOT_FOUND);
        }
        throw new DomainException(Kind.CONFLICT);
    }

    @Transactional
    public void correct(long number, UUID id, UUID author, LearningResultCorrection input) {
        String note = validate(input.details());
        if (repository.advanceVersion(number, id, input.version()) == 0) {
            throw new DomainException(repository.findOriginal(number, id).isPresent() ? Kind.CONFLICT : Kind.NOT_FOUND);
        }
        repository.insertRevision(id, input.version() + 1, author, input.details(), note);
    }

    private String validate(LearningResultDetails details) {
        if (details.occurredOn().isAfter(LocalDate.now(MINSK))) {
            throw new DomainException(Kind.UNPROCESSABLE_ENTITY);
        }
        return details.note() == null ? "" : details.note().strip();
    }
}
