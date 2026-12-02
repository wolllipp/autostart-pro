# AutoStart Pro

- Read the roadmap, active Spec Kit feature, and applicable MyBrain notes before implementation.
- Use Spec Kit for requirements, planning, tasks, implementation and verification. Use Graphify to inspect source relationships once the codebase exists.
- Use Conventional Commits for every commit: `type(scope): imperative summary`. Types include `feat`, `fix`, `docs`, `refactor`, `test`, `build`, `ci` and `chore`.
- Check the active feature's acceptance scenarios before closing a task. Record evidence and keep provisional decisions explicit.
- Keep original academic submissions, real student records, credentials and provider secrets outside Git.
- Keep Graphify outputs local. Leave `graphify-out/` ignored and never stage, commit, or push generated graphs, reports, indexes, or caches.
- Follow the Coworks backend package structure. Put HTTP routing in `controller`, standalone request and response contracts in `dto`, transactional business rules in `service`, and SQL and row mapping in `repository`. Put internal business types in `model` and map domain failures to HTTP in `exception`. Services must not use `JdbcClient` directly.
