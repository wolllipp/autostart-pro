FROM eclipse-temurin:17-jdk AS build
WORKDIR /app
COPY .mvn/ .mvn/
COPY --chmod=755 mvnw ./
COPY pom.xml ./
COPY src/ src/
RUN ./mvnw --batch-mode package

FROM eclipse-temurin:17-jre
WORKDIR /app
COPY --from=build /app/target/autostart-api-*.jar /app/app.jar
USER 10001:10001
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
