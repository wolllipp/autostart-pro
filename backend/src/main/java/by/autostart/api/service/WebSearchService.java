package by.autostart.api.service;

import by.autostart.api.dto.search.WebSearchRequest;
import by.autostart.api.dto.search.WebSearchResponse;
import by.autostart.api.dto.search.WebSearchResult;
import by.autostart.api.exception.DomainException;
import by.autostart.api.exception.SearchRateLimitException;

import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.time.format.ResolverStyle;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Set;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import tools.jackson.databind.JsonNode;

@Service
public class WebSearchService {
    private static final URI ENDPOINT = URI.create("https://api.perplexity.ai/search");
    private static final Set<String> COUNTRIES = Set.of(Locale.getISOCountries());
    private static final Set<String> LANGUAGES = Set.of(Locale.getISOLanguages());
    private static final DateTimeFormatter FILTER_DATE =
            DateTimeFormatter.ofPattern("MM/dd/uuuu", Locale.ROOT).withResolverStyle(ResolverStyle.STRICT);

    private final String apiKey;
    private final RestClient client;
    private final URI endpoint;

    @Autowired
    public WebSearchService(@Value("${PERPLEXITY_API_KEY:}") String apiKey) {
        this(apiKey, ENDPOINT);
    }

    WebSearchService(String apiKey, URI endpoint) {
        this.apiKey = apiKey;
        this.endpoint = endpoint;
        var requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(Duration.ofSeconds(4));
        requestFactory.setReadTimeout(Duration.ofSeconds(15));
        client = RestClient.builder().requestFactory(requestFactory).build();
    }

    public WebSearchResponse search(WebSearchRequest request) {
        validate(request);
        if (apiKey.isBlank()) {
            throw new DomainException(DomainException.Kind.SERVICE_UNAVAILABLE, "Web search is not configured");
        }

        WebSearchResponse response;
        try {
            response = client.post().uri(endpoint)
                    .headers(headers -> headers.setBearerAuth(apiKey))
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(request)
                    .retrieve()
                    .body(WebSearchResponse.class);
        } catch (RestClientResponseException failure) {
            switch (failure.getStatusCode().value()) {
                case 400, 422 -> throw badRequest("The search provider rejected the query or filters");
                case 401, 403 -> throw new DomainException(DomainException.Kind.SERVICE_UNAVAILABLE,
                        "Web search provider authentication failed");
                case 429 -> {
                    HttpHeaders headers = failure.getResponseHeaders();
                    throw new SearchRateLimitException(headers == null ? null : headers.getFirst(HttpHeaders.RETRY_AFTER));
                }
                default -> throw upstreamFailure();
            }
        } catch (RestClientException failure) {
            throw upstreamFailure();
        }

        if (response == null || response.results() == null) {
            throw upstreamFailure();
        }
        var unique = new LinkedHashMap<String, WebSearchResult>();
        for (WebSearchResult result : response.results()) {
            if (result == null || result.url() == null || result.url().isBlank()
                    || result.title() == null || result.snippet() == null) {
                throw upstreamFailure();
            }
            unique.putIfAbsent(result.url(), result);
        }
        return new WebSearchResponse(List.copyOf(unique.values()));
    }

    private static void validate(WebSearchRequest request) {
        JsonNode query = request.query();
        if (query != null && query.isArray() && query.size() >= 1 && query.size() <= 5) {
            for (JsonNode entry : query) {
                validateQuery(entry);
            }
        } else {
            validateQuery(query);
        }
        if (request.country() != null && !COUNTRIES.contains(request.country())) {
            throw badRequest("country must be an ISO 3166-1 alpha-2 code");
        }
        if (request.languageFilter() != null && !LANGUAGES.containsAll(request.languageFilter())) {
            throw badRequest("search_language_filter requires ISO 639-1 codes");
        }
        validateDate(request.publishedAfter());
        validateDate(request.publishedBefore());
        validateDate(request.updatedAfter());
        validateDate(request.updatedBefore());
    }

    private static void validateQuery(JsonNode query) {
        if (query == null || !query.isString() || query.stringValue().isBlank()
                || query.stringValue().getBytes(StandardCharsets.UTF_8).length > 8192) {
            throw badRequest("query must contain one to five nonblank strings, each at most 8192 UTF-8 bytes");
        }
    }

    private static void validateDate(String value) {
        if (value != null) {
            try {
                LocalDate.parse(value, FILTER_DATE);
            } catch (DateTimeParseException failure) {
                throw badRequest("Date filters must use MM/DD/YYYY");
            }
        }
    }

    private static DomainException badRequest(String message) {
        return new DomainException(DomainException.Kind.BAD_REQUEST, message);
    }

    private static DomainException upstreamFailure() {
        return new DomainException(DomainException.Kind.BAD_GATEWAY, "Web search provider is unavailable");
    }
}
