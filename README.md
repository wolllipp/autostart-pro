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

### Docker Compose

```sh
cp .env.example .env
docker compose up --build -d
curl -fsS http://127.0.0.1:8080/actuator/health
curl -fsS http://127.0.0.1:8080/api/v1/status
docker compose down
```

Compose запускает PostgreSQL 16 и ждёт её готовности перед запуском API. Данные хранятся в именованном томе. В примере пароль подходит для локальной разработки, а порт API слушает только loopback. Номер порта можно изменить в `.env`.

### Запуск с собственной PostgreSQL

Нужны Java 17 и доступная база. Задайте `DATABASE_URL` (например, `jdbc:postgresql://localhost:5432/autostart`), `DATABASE_USER` и `DATABASE_PASSWORD`.

```sh
cd backend
./mvnw --batch-mode verify
java -jar target/autostart-api-0.1.0-SNAPSHOT.jar
```

В Windows вместо `./mvnw` используйте `mvnw.cmd`. Ход работ приведён в [спецификации каркаса](specs/002-runtime-foundation/spec.md).

## Дизайн

Локальный исходник «Макеты_интерфейса_АвтоСтарт_Про.pdf» содержит четыре веб-макета: главную, кабинет курсанта, панель менеджера и панель администратора. Общие элементы — тёмные поверхности, синие действия и бирюзовые индикаторы. Для Expo проектируем мобильную навигацию и адаптируем сценарии посетителя и курсанта.
