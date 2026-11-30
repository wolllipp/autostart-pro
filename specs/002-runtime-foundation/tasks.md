# Задачи

- [x] Добавить Spring Boot API и проверить сборку.
- [x] Запустить API с чистым PostgreSQL и проверить оба HTTP-маршрута.
- [x] Добавить Maven Wrapper и воспроизводимый Compose.
- [ ] Подключить React и Expo к общему API.
- [ ] Настроить CI и проверить запуск из чистого checkout.

Проверено локально: Java 17, Spring Boot 4.1.0, Maven 3.9.14, временный чистый PostgreSQL 14. Maven собрал исполняемый JAR, /actuator/health вернул UP, /api/v1/status вернул ok. Доменная схема пока не добавлена.

Проверено: Maven Wrapper 3.9.14 собрал JAR. Compose собрал образ API, запустил PostgreSQL 16 на новом томе и дождался healthcheck. /actuator/health вернул UP, /api/v1/status вернул ok.
