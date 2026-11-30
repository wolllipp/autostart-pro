# Задачи

- [x] Добавить Spring Boot API и проверить сборку.
- [x] Запустить API с чистым PostgreSQL и проверить оба HTTP-маршрута.
- [x] Добавить Maven Wrapper и воспроизводимый Compose.
- [x] Подключить React и Expo к общему API для `GET /api/v1/status`; доменные сценарии остаются локальными демонстрациями.
- [x] Настроить CI для Maven, Vite и Expo typecheck/build и проверить frontend сборки локально.

Проверено локально: Java 17, Spring Boot 4.1.0, Maven 3.9.14, временный чистый PostgreSQL 14. Maven собрал исполняемый JAR, /actuator/health вернул UP, /api/v1/status вернул ok. Доменная схема пока не добавлена.

Проверено: Maven Wrapper 3.9.14 собрал JAR. Compose собрал образ API, запустил PostgreSQL 16 на новом томе и дождался healthcheck. /actuator/health вернул UP, /api/v1/status вернул ok.

Клиентский срез: веб-приложение Vite проксирует status API и демонстрирует анкету без отправки данных; Expo показывает главную курсанта с локальными fixture-сводками и формой проверки/подтверждения записи. В обоих клиентах есть loading/error/retry для status API. Поведение доменной записи не подтверждено и не сохраняется.

Проверено 2026-12-01: `web/npm run build`, `mobile/npm run typecheck`, `mobile/expo install --check` и `mobile/expo export --platform android` завершились успешно. Expo dependency check использовал SDK 58 локальную карту пакетов в offline mode. Compose API ответил `{"status":"ok"}`; `/actuator/health` вернул `UP`, Vite proxy вернул `{"status":"ok"}`. Ручная проверка в браузере недоступна: browser access host не ответил; responsive CSS и нативная клавиатурная доступность формы просмотрены по коду, но визуально/интерактивно не подтверждены.

Веб-сборка, проверка типов Expo и экспорт Android прошли. Проверены HTTP-ответы Spring Boot и веб-прокси Vite. Визуальная и клавиатурная проверка в браузере, запуск Expo на устройстве и первый прогон GitHub Actions остаются открытыми.
