package by.autostart.api.service;

import by.autostart.api.dto.admission.ApplicationQueueEntryResponse;
import by.autostart.api.dto.admission.StudentEnrollmentResponse;
import by.autostart.api.dto.admission.TrainingCategoryResponse;
import by.autostart.api.exception.DomainException;
import by.autostart.api.model.ApplicationStatus;
import by.autostart.api.model.ApplicationSubmission;
import by.autostart.api.repository.TrainingApplicationRepository;

import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TrainingApplicationService {
    private final TrainingApplicationRepository repository;

    public TrainingApplicationService(TrainingApplicationRepository repository) {
        this.repository = repository;
    }

    public List<TrainingCategoryResponse> categories() {
        return repository.findActiveCategories();
    }

    @Transactional
    public void submit(UUID id, String category, String name, String phone, String email) {
        String cleanName = name.strip();
        String cleanPhone = phone.replaceAll("[ ()-]", "");
        String cleanEmail = email == null || email.isBlank() ? null : email;
        if (cleanName.length() < 2 || !cleanPhone.matches("[+]?[0-9]{7,15}")) {
            throw new DomainException(DomainException.Kind.BAD_REQUEST);
        }

        int inserted = repository.insertSubmission(id, category, cleanName, cleanPhone, cleanEmail);
        if (inserted == 1) return;

        ApplicationSubmission existing = repository.findSubmission(id)
                .orElseThrow(() -> new DomainException(DomainException.Kind.UNPROCESSABLE_ENTITY));
        if (!existing.category().equals(category) || !existing.name().equals(cleanName)
                || !existing.phone().equals(cleanPhone) || !Objects.equals(existing.email(), cleanEmail)) {
            throw new DomainException(DomainException.Kind.CONFLICT);
        }
    }

    public List<ApplicationQueueEntryResponse> queue(int offset, int limit, ApplicationStatus status) {
        return repository.findQueue(offset, limit, status);
    }

    @Transactional
    public void process(UUID id, int version, ApplicationStatus target, String comment, UUID actor) {
        String current = repository.findStatus(id)
                .orElseThrow(() -> new DomainException(DomainException.Kind.NOT_FOUND));
        if (!ApplicationStatus.valueOf(current).next().contains(target)) {
            throw new DomainException(DomainException.Kind.CONFLICT);
        }

        String cleanComment = comment == null ? null : comment.strip();
        int changed = repository.updateStatus(id, version, current, target, cleanComment, actor);
        if (changed == 0) throw new DomainException(DomainException.Kind.CONFLICT);
        repository.insertTransition(id, version + 1, target, cleanComment, actor);
    }

    @Transactional
    public StudentEnrollmentResponse enroll(UUID id, String email, UUID actor) {
        var application = repository.lockApplication(id)
                .orElseThrow(() -> new DomainException(DomainException.Kind.NOT_FOUND));
        String normalized = email.strip().toLowerCase(Locale.ROOT);
        if (!ApplicationStatus.APPROVED.name().equals(application.status())
                || (application.email() != null && !normalized.equalsIgnoreCase(application.email()))) {
            throw new DomainException(DomainException.Kind.CONFLICT);
        }
        UUID student = repository.lockActiveStudent(normalized)
                .orElseThrow(() -> new DomainException(DomainException.Kind.UNPROCESSABLE_ENTITY));

        repository.insertEnrollment(id, student, application.category(), actor);
        return repository.findEnrollment(id, student)
                .orElseThrow(() -> new DomainException(DomainException.Kind.CONFLICT));
    }

    public Optional<StudentEnrollmentResponse> myEnrollment(UUID student) {
        return repository.findStudentEnrollment(student);
    }
}
