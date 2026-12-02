package by.autostart.api.exception;

public class DomainException extends RuntimeException {
    public enum Kind { BAD_REQUEST, UNAUTHORIZED, FORBIDDEN, NOT_FOUND, CONFLICT, UNPROCESSABLE_ENTITY, BAD_GATEWAY, SERVICE_UNAVAILABLE }

    private final Kind kind;

    public DomainException(Kind kind) {
        this(kind, null);
    }

    public DomainException(Kind kind, String message) {
        this(kind, message, null);
    }

    public DomainException(Kind kind, String message, Throwable cause) {
        super(message, cause);
        this.kind = kind;
    }

    public Kind kind() {
        return kind;
    }
}
