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

## Клиенты

### Публичный сайт React

```sh
cd web
npm ci
npm run dev
```

Vite проксирует `/api` и `/actuator` на `http://127.0.0.1:8080`. Для другого адреса создайте `web/.env.local` с `VITE_API_TARGET=http://host:port`. `npm run build` создаёт production bundle в `web/dist/`.

Сайт показывает состояние `GET /api/v1/status` с кнопкой повтора при ошибке. Анкета — интерактивная локальная демонстрация: до появления доменного API она не отправляет и не сохраняет введённые данные.

### Кабинет курсанта Expo

```sh
cd mobile
npm ci
cp .env.example .env
npm start
```

В `mobile/.env` задайте `EXPO_PUBLIC_API_URL` адресом, достижимым с телефона/эмулятора. При физической проверке на телефоне укажите IP компьютера в локальной сети и запустите Compose с `API_BIND_ADDRESS=0.0.0.0` в доверенной сети; после проверки верните loopback. Адрес `127.0.0.1` с телефона указывает на сам телефон. Для Android Emulator обычно используйте `10.0.2.2` вместо `127.0.0.1`.

Главная, прогресс и расписание в Expo используют явно помеченные демонстрационные данные. Кнопка выбора открывает карточку проверки и локальное подтверждение, но не бронирует занятие.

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
