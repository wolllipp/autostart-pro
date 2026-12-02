package by.autostart.api.model;

import java.util.List;

public enum ApplicationStatus {
    NEW, IN_REVIEW, APPROVED, REJECTED;

    public List<ApplicationStatus> next() {
        return switch (this) {
            case NEW -> List.of(IN_REVIEW);
            case IN_REVIEW -> List.of(APPROVED, REJECTED);
            case APPROVED, REJECTED -> List.of();
        };
    }
}
