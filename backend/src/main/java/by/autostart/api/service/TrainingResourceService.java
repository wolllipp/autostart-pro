package by.autostart.api.service;

import by.autostart.api.dto.catalog.PublicTrainingResourceResponse;
import by.autostart.api.dto.catalog.ResourceDetailsRequest;
import by.autostart.api.dto.catalog.ResourceDirectoryResponse;
import by.autostart.api.dto.catalog.TrainingResourceResponse;
import by.autostart.api.exception.DomainException;
import by.autostart.api.model.ResourceKind;
import by.autostart.api.repository.TrainingResourceRepository;

import java.util.List;
import java.util.Locale;
import java.util.UUID;

import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TrainingResourceService {
    private final TrainingResourceRepository repository;

    public TrainingResourceService(TrainingResourceRepository repository) {
        this.repository = repository;
    }

    public List<PublicTrainingResourceResponse> publicList(ResourceKind kind, int offset, int limit) {
        return repository.findPublic(kind, offset, limit);
    }

    public ResourceDirectoryResponse directory(ResourceKind kind, String search, int offset, int limit) {
        String term = search.strip().toLowerCase(Locale.ROOT);
        List<TrainingResourceResponse> entries = repository.search(kind, term, search.strip().toUpperCase(Locale.ROOT), offset, limit);
        return new ResourceDirectoryResponse(entries, repository.findCategories());
    }

    @Transactional
    public TrainingResourceResponse save(ResourceKind kind, UUID id, Integer version, ResourceDetailsRequest input) {
        UUID resourceId = id == null ? UUID.randomUUID() : id;
        String code = input.code().strip().toUpperCase(Locale.ROOT);
        String name = input.name().strip();
        if (code.length() > 32) throw new DomainException(DomainException.Kind.BAD_REQUEST);
        List<String> categories = input.categories().stream().distinct().sorted().toList();

        try {
            if (id == null) {
                repository.insertResource(resourceId, kind, code, name);
            } else {
                int changed = repository.updateResource(id, kind, code, name, version);
                checkChanged(changed, kind, id);
            }
        } catch (DuplicateKeyException conflict) {
            throw new DomainException(DomainException.Kind.CONFLICT, "Duplicate resource code", conflict);
        }

        List<String> previous = repository.findCategoryCodes(resourceId);
        if (!previous.equals(categories)) {
            if (!categories.containsAll(repository.findScheduledCategories(resourceId))) {
                throw new DomainException(DomainException.Kind.CONFLICT);
            }
            var valid = repository.lockActiveCategories(categories);
            if (!valid.equals(categories)) throw new DomainException(DomainException.Kind.UNPROCESSABLE_ENTITY);
            repository.deleteCategories(resourceId);
            for (String category : categories) {
                repository.insertCategory(resourceId, category);
            }
        }

        return repository.readSavedResource(resourceId, code, name, categories);
    }

    @Transactional
    public void availability(ResourceKind kind, UUID id, int version, boolean active) {
        int changed = repository.updateAvailability(kind, id, version, active);
        checkChanged(changed, kind, id);
        if (!active && !repository.findScheduledCategories(id).isEmpty()) {
            throw new DomainException(DomainException.Kind.CONFLICT);
        }
    }

    private void checkChanged(int changed, ResourceKind kind, UUID id) {
        if (changed == 1) return;
        boolean exists = repository.exists(kind, id);
        throw new DomainException(exists ? DomainException.Kind.CONFLICT : DomainException.Kind.NOT_FOUND);
    }
}
