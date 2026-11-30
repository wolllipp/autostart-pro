# АвтоСтарт Про

Система автошколы для обработки заявок, ведения расписания и самостоятельной записи курсантов на вождение.

Java и Spring Boot · React · React Native и Expo · PostgreSQL.

- [План реализации](docs/roadmap.md)
- [Конституция проекта](.specify/memory/constitution.md)
- [Базовая спецификация](specs/001-autoschool-baseline/spec.md)
- [План этапа](specs/001-autoschool-baseline/plan.md)
- [Задачи и проверки](specs/001-autoschool-baseline/tasks.md)
- [Решения и открытые вопросы](specs/001-autoschool-baseline/research.md)

Spec Kit 1.4.5 установлен с интеграцией Codex. Чтобы выбрать базовую спецификацию в новом checkout, создайте локальный `.specify/feature.json` со значением `{"feature_directory":"specs/001-autoschool-baseline"}`. Дальше используйте навыки `$speckit-…` по активной спецификации. Сообщения коммитов следуют Conventional Commits.

## Первый запуск API

Нужны Java 17, Maven и доступная PostgreSQL. Задайте `DATABASE_URL` (например, `jdbc:postgresql://localhost:5432/autostart`), `DATABASE_USER` и `DATABASE_PASSWORD` для локальной базы.

```sh
mvn -f backend/pom.xml package
java -jar backend/target/autostart-api-0.1.0-SNAPSHOT.jar
```

Проверки — `GET /actuator/health` и `GET /api/v1/status`. Ход работ приведён в [спецификации каркаса](specs/002-runtime-foundation/spec.md).
