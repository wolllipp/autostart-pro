package by.autostart.api.config;

import java.util.Set;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springdoc.core.customizers.OpenApiCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
class ApiDocumentation {
    private static final String SESSION = "sessionToken";
    private static final Set<String> PUBLIC_PATHS = Set.of(
            "/api/v1/status", "/api/v1/auth/register", "/api/v1/auth/login",
            "/api/v1/applications", "/api/v1/categories");

    @Bean
    OpenAPI apiDefinition() {
        return new OpenAPI()
                .info(new Info().title("АвтоСтарт Про API").version("v1")
                        .description("Для защищённых операций используйте accessToken из ответа POST /api/v1/auth/login."))
                .components(new Components().addSecuritySchemes(SESSION,
                        new SecurityScheme().type(SecurityScheme.Type.HTTP).scheme("bearer")))
                .addSecurityItem(new SecurityRequirement().addList(SESSION));
    }

    @Bean
    OpenApiCustomizer publicOperations() {
        return definition -> definition.getPaths().forEach((path, item) -> {
            if (PUBLIC_PATHS.contains(path) || path.startsWith("/api/v1/resources/")) {
                item.readOperations().forEach(operation -> operation.setSecurity(java.util.List.of()));
            }
        });
    }
}
