package by.autostart.api.exception;

public class SearchRateLimitException extends RuntimeException {
    private final String retryAfter;

    public SearchRateLimitException(String retryAfter) {
        super("Web search is rate limited");
        this.retryAfter = retryAfter;
    }

    public String retryAfter() {
        return retryAfter;
    }
}
