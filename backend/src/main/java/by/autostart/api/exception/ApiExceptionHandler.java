package by.autostart.api.exception;

import java.io.IOException;

import jakarta.servlet.http.HttpServletResponse;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
class ApiExceptionHandler {
    @ExceptionHandler(DomainException.class)
    void handleDomainException(DomainException exception, HttpServletResponse response) throws IOException {
        HttpStatus status = switch (exception.kind()) {
            case BAD_GATEWAY -> HttpStatus.BAD_GATEWAY;
            case SERVICE_UNAVAILABLE -> HttpStatus.SERVICE_UNAVAILABLE;
            case BAD_REQUEST -> HttpStatus.BAD_REQUEST;
            case UNAUTHORIZED -> HttpStatus.UNAUTHORIZED;
            case FORBIDDEN -> HttpStatus.FORBIDDEN;
            case NOT_FOUND -> HttpStatus.NOT_FOUND;
            case CONFLICT -> HttpStatus.CONFLICT;
            case UNPROCESSABLE_ENTITY -> HttpStatus.UNPROCESSABLE_CONTENT;
        };
        response.sendError(status.value(), exception.getMessage());
    }

    @ExceptionHandler(SearchRateLimitException.class)
    void handleSearchRateLimit(SearchRateLimitException exception, HttpServletResponse response) throws IOException {
        if (exception.retryAfter() != null) {
            response.setHeader(HttpHeaders.RETRY_AFTER, exception.retryAfter());
        }
        response.sendError(HttpStatus.TOO_MANY_REQUESTS.value(), exception.getMessage());
    }
}
