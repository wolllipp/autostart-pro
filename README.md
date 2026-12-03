# АвтоСтарт Про

Система автошколы для обработки заявок, ведения расписания и самостоятельной записи курсантов на вождение.

Java и Spring Boot · React и TypeScript · PostgreSQL. Целевая среда — браузер на компьютере.

- [План реализации](docs/roadmap.md)
- [Локальная демонстрация и сверка материалов](docs/defense.md)
- [Конституция проекта](.specify/memory/constitution.md)
- [Базовая спецификация](specs/001-autoschool-baseline/spec.md)
- [План этапа](specs/001-autoschool-baseline/plan.md)
- [Задачи и проверки](specs/001-autoschool-baseline/tasks.md)
- [Решения и открытые вопросы](specs/001-autoschool-baseline/research.md)

Spec Kit 1.4.5 установлен с интеграцией Codex. Чтобы выбрать базовую спецификацию в новом checkout, создайте локальный `.specify/feature.json` со значением `{"feature_directory":"specs/001-autoschool-baseline"}`. Дальше используйте навыки `$speckit-…` по активной спецификации. Сообщения коммитов следуют Conventional Commits.

## Быстрый запуск одним контейнером

Запустите Docker Desktop и выполните из папки проекта в PowerShell или другом терминале:

```powershell
docker compose -f compose.single.yaml up --build --wait
```

Первая сборка скачивает базовые образы и зависимости. Для повторного запуска готового образа используйте ту же команду без `--build`. Java и Node.js на компьютере устанавливать не требуется.

- [Лендинг](http://127.0.0.1:8080/)
- [Личный кабинет](http://127.0.0.1:8080/cabinet)
- [Swagger UI](http://127.0.0.1:8080/swagger-ui.html)
- [Проверка готовности](http://127.0.0.1:8080/actuator/health)

Для первого входа администратором перед запуском укажите `BOOTSTRAP_ADMIN_EMAIL` и `BOOTSTRAP_ADMIN_PASSWORD` в файле `.env`. Для публичного лендинга и самостоятельной регистрации файл `.env` необязателен.

Остановка с сохранением данных:

```powershell
docker compose -f compose.single.yaml down
```

Данные хранятся в отдельном томе `autostart-single_postgres-data`. Если уже запущен режим разработки на порту 8080, остановите его командой `docker compose down` перед быстрым запуском. База режима разработки остаётся в его собственном томе.

## Запуск для разработки

Нужны Docker с Compose и Node.js 20 или новее. Из корня репозитория:

```sh
cp .env.example .env
```

В локальном `.env` задайте `BOOTSTRAP_ADMIN_EMAIL` и `BOOTSTRAP_ADMIN_PASSWORD`, затем запустите API и PostgreSQL.

```sh
docker compose up --build -d
curl -fsS http://127.0.0.1:8080/actuator/health
```

Во втором терминале из корня репозитория:

```sh
npm --prefix web ci
npm --prefix web run dev
```

- [Лендинг](http://127.0.0.1:5173/)
- [Личный кабинет](http://127.0.0.1:5173/cabinet)
- [Swagger UI](http://127.0.0.1:8080/swagger-ui.html)
- [OpenAPI JSON](http://127.0.0.1:8080/v3/api-docs)

В Swagger выполните `POST /api/v1/auth/login`, скопируйте `accessToken` и введите его в **Authorize**. Доступ к операциям определяется ролью. При запуске Java напрямую Swagger включается через `API_DOCS_ENABLED=true`. В Compose его можно отключить через `API_DOCS_ENABLED=false`.

PostgreSQL 16 хранит данные в именованном томе. Для остановки контейнеров используйте `docker compose down`. Синтетический набор для показа описан в [сценарии демонстрации](docs/defense.md).

## Клиенты

### Лендинг и личный кабинет React

```sh
cd web
npm ci
npm run dev
```

Vite проксирует `/api` и `/actuator` на `http://127.0.0.1:8080`. Для другого адреса создайте `web/.env.local` с `VITE_API_TARGET=http://host:port`. `npm run build` создаёт production bundle в `web/dist/`.

Лендинг доступен по `/`, личный кабинет по `/cabinet`. При развёртывании статических файлов веб-сервер должен отдавать `index.html` для `/cabinet` и проксировать `/api` в Spring Boot. Анкета лендинга сохраняет заявку через API. В кабинете функции доступны по роли.

Ранний прототип Expo хранится в `mobile/` для истории. GitHub Actions проверяет бэкенд и веб-клиент.

### Запуск с собственной PostgreSQL

Нужны Java 17 и доступная база. Задайте `DATABASE_URL` (например, `jdbc:postgresql://localhost:5432/autostart`), `DATABASE_USER` и `DATABASE_PASSWORD`.

```sh
cd backend
./mvnw --batch-mode verify
java -jar target/autostart-api-0.1.0-SNAPSHOT.jar
```

В Windows вместо `./mvnw` используйте `mvnw.cmd`. Ход работ приведён в [спецификации каркаса](specs/002-runtime-foundation/spec.md).

## Дизайн

[Новые каркасные макеты](docs/wireframes.md) описывают публичный сайт, все кабинеты и мобильный сценарий Expo. Исходные учебные макеты хранятся локально.

## Первый администратор

Для первоначального запуска задайте `BOOTSTRAP_ADMIN_EMAIL` и `BOOTSTRAP_ADMIN_PASSWORD` в локальном `.env` для Compose или в окружении Java. Используйте отдельный email и пароль из 12 и более символов, до 72 байт UTF-8. После успешного создания администратора уберите эти параметры и перезапустите API.

Авторизованный администратор может просматривать аккаунты через `GET /api/v1/admin/users` (параметры `search`, `offset`, `limit`) и менять доступ через `PATCH /api/v1/admin/users/{id}/access` с полями `role` (`STUDENT`, `MANAGER`, `ADMIN`) и `blocked` (boolean). Реальные изменения отзывают сессии аккаунта и записываются в журнал. Последний активный администратор защищён от блокировки и понижения роли.
