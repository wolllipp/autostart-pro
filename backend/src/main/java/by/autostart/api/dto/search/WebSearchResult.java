package by.autostart.api.dto.search;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record WebSearchResult(
        String title,
        String url,
        String snippet,
        String date,
        @JsonProperty("last_updated") String lastUpdated
) {}
