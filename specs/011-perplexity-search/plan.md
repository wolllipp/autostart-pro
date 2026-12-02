# Implementation plan

Add a manager route with explicit request and response DTOs and a Spring service using the existing HTTP and JSON stack. Forward supported filters to Perplexity in one request. Preserve the existing domain error convention and forward Retry-After on rate limiting. Pass the optional provider key from the host into the Compose API service. Keep the React client and database outside this change.

## Local invocation

Set `PERPLEXITY_API_KEY` in the backend process environment. With Docker Compose, export it before running `docker compose up -d --build api`. Spring Boot can also read it directly from the process environment. An API key is available from the [Perplexity API Console](https://console.perplexity.ai).

Send a POST with the project's manager or administrator session token as `AUTOSTART_TOKEN`. Opening the URL in the browser address bar sends a GET. Use the published backend port for the running Compose project (8080 by default, 58094 for the local defence preview):

```sh
curl --fail-with-body http://127.0.0.1:8080/api/v1/manager/web-search \
  -H "Authorization: Bearer $AUTOSTART_TOKEN" \
  -H 'Content-Type: application/json' \
  --data '{"query":["Минск ПДД парковка","Минск правила движения"],"max_results":3,"country":"BY","search_language_filter":["ru"]}'
```

The optional filter keys match the [Search API reference](https://docs.perplexity.ai/api-reference/search-post). Omit `max_results` to use the provider default of 10. For HTTP 429, wait for the returned `Retry-After` when present. The integration does not repeat failed requests automatically.
