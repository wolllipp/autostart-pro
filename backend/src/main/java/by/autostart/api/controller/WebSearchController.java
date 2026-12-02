package by.autostart.api.controller;

import by.autostart.api.dto.search.WebSearchRequest;
import by.autostart.api.dto.search.WebSearchResponse;
import by.autostart.api.service.WebSearchService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
class WebSearchController {
    private final WebSearchService search;

    WebSearchController(WebSearchService search) {
        this.search = search;
    }

    @PostMapping("/api/v1/manager/web-search")
    WebSearchResponse search(@Valid @RequestBody WebSearchRequest request) {
        return search.search(request);
    }
}
