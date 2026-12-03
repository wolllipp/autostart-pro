package by.autostart.api.exception;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import jakarta.servlet.http.HttpServletRequest;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import tools.jackson.core.JacksonException;

@RestControllerAdvice
class ApiExceptionHandler {
    record FieldIssue(String field, String code) {}

    record ApiError(Instant timestamp, int status, String error, String path,
            String code, String message, String requestId, List<FieldIssue> fields) {}

    @ExceptionHandler(MethodArgumentNotValidException.class)
    ResponseEntity<ApiError> handleValidation(MethodArgumentNotValidException exception, HttpServletRequest request) {
        var fields = exception.getBindingResult().getFieldErrors().stream()
                .map(error -> new FieldIssue(error.getField(), error.getCode()))
                .toList();
        return error(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", "Request validation failed", request, fields)
                .body();
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    ResponseEntity<ApiError> handleUnreadableBody(HttpMessageNotReadableException exception, HttpServletRequest request) {
        var fields = new ArrayList<FieldIssue>();
        if (exception.getCause() instanceof JacksonException jackson && !jackson.getPath().isEmpty()) {
            var path = new StringBuilder();
            for (var element : jackson.getPath()) {
                if (element.getPropertyName() != null) {
                    if (!path.isEmpty()) path.append('.');
                    path.append(element.getPropertyName());
                } else if (element.getIndex() >= 0) {
                    path.append('[').append(element.getIndex()).append(']');
                }
            }
            if (!path.isEmpty()) fields.add(new FieldIssue(path.toString(), "InvalidValue"));
        }
        return error(HttpStatus.BAD_REQUEST, "INVALID_BODY", "Request body is missing or invalid", request, fields)
                .body();
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    ResponseEntity<ApiError> handleInvalidParameter(MethodArgumentTypeMismatchException exception, HttpServletRequest request) {
        return error(HttpStatus.BAD_REQUEST, "INVALID_PARAMETER", "Invalid request parameter", request,
                List.of(new FieldIssue(exception.getName(), "InvalidValue"))).body();
    }

    @ExceptionHandler(MissingServletRequestParameterException.class)
    ResponseEntity<ApiError> handleMissingParameter(MissingServletRequestParameterException exception, HttpServletRequest request) {
        return error(HttpStatus.BAD_REQUEST, "INVALID_PARAMETER", "Missing request parameter", request,
                List.of(new FieldIssue(exception.getParameterName(), "Required"))).body();
    }

    @ExceptionHandler(DomainException.class)
    ResponseEntity<ApiError> handleDomainException(DomainException exception, HttpServletRequest request) {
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
        return error(status, exception.kind().name(), exception.getMessage(), request, List.of()).body();
    }

    @ExceptionHandler(SearchRateLimitException.class)
    ResponseEntity<ApiError> handleSearchRateLimit(SearchRateLimitException exception, HttpServletRequest request) {
        var result = error(HttpStatus.TOO_MANY_REQUESTS, "RATE_LIMITED", exception.getMessage(), request, List.of());
        if (exception.retryAfter() != null) result.headers().set(HttpHeaders.RETRY_AFTER, exception.retryAfter());
        return result.body();
    }

    private record ErrorResponse(HttpStatus status, HttpHeaders headers, ApiError error) {
        ResponseEntity<ApiError> body() {
            return new ResponseEntity<>(error, headers, status);
        }
    }

    private ErrorResponse error(HttpStatus status, String code, String message, HttpServletRequest request,
            List<FieldIssue> fields) {
        String requestId = UUID.randomUUID().toString();
        var headers = new HttpHeaders();
        headers.set("X-Request-ID", requestId);
        return new ErrorResponse(status, headers, new ApiError(Instant.now(), status.value(), status.getReasonPhrase(),
                request.getRequestURI(), code, message == null ? status.getReasonPhrase() : message, requestId, fields));
    }
}
