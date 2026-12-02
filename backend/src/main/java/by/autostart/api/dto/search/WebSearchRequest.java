package by.autostart.api.dto.search;

import java.util.List;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import tools.jackson.databind.JsonNode;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record WebSearchRequest(
        @NotNull JsonNode query,
        @JsonProperty("max_results") @Min(1) @Max(20) Integer maxResults,
        @Pattern(regexp = "[A-Z]{2}") String country,
        @JsonProperty("search_domain_filter") @Size(max = 200)
        List<@NotBlank @Size(max = 253) String> domainFilter,
        @JsonProperty("search_language_filter") @Size(max = 20)
        List<@NotNull @Pattern(regexp = "[a-z]{2}") String> languageFilter,
        @JsonProperty("search_after_date_filter") String publishedAfter,
        @JsonProperty("search_before_date_filter") String publishedBefore,
        @JsonProperty("last_updated_after_filter") String updatedAfter,
        @JsonProperty("last_updated_before_filter") String updatedBefore,
        @JsonProperty("search_recency_filter")
        @Pattern(regexp = "hour|day|week|month|year") String recencyFilter
) {}
