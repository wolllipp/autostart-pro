FROM node:24-bookworm-slim AS web-build
WORKDIR /app
COPY web/package*.json ./
RUN npm ci
COPY web/ ./
RUN npm run build

FROM eclipse-temurin:17-jdk-jammy AS api-build
WORKDIR /app
COPY backend/.mvn/ .mvn/
COPY --chmod=755 backend/mvnw ./
COPY backend/pom.xml ./
COPY backend/src/ src/
COPY --from=web-build /app/dist/ src/main/resources/static/
RUN ./mvnw --batch-mode package

FROM eclipse-temurin:17-jre-jammy AS java

FROM postgres:16-bookworm
COPY --from=java /opt/java/openjdk /opt/java/openjdk
ENV JAVA_HOME=/opt/java/openjdk
ENV PATH="${JAVA_HOME}/bin:${PATH}"
WORKDIR /app
COPY --from=api-build /app/target/autostart-api-*.jar /app/app.jar
COPY --chmod=755 scripts/start-single-container.sh /usr/local/bin/start-autostart
STOPSIGNAL SIGTERM
EXPOSE 8080
ENTRYPOINT ["/usr/local/bin/start-autostart"]
