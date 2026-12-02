# Tasks

- [x] Verify the official Search API contract and authentication.
- [x] Add protected routing, request validation, provider transport and URL deduplication.
- [x] Verify request and response behavior locally, including missing configuration and rate limiting.
- [ ] Verify one live request with a configured API key and authorization to incur the request cost.

Local verification passed on 1 December 2026. Maven wrapper verification and the web build succeeded. A local HTTP test double verified the outgoing request, ranked URL deduplication, optional dates, invalid input, missing configuration, upstream 401, and 429 with Retry-After. A live call is pending an API key in the process environment and authorization to incur the cost.
