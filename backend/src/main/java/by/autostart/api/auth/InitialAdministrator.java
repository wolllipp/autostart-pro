package by.autostart.api.auth;

import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.UUID;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.env.Environment;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
class InitialAdministrator implements ApplicationRunner {
    private final Environment environment;
    private final JdbcClient jdbc;
    private final PasswordEncoder passwords;

    InitialAdministrator(Environment environment, JdbcClient jdbc, PasswordEncoder passwords) {
        this.environment = environment;
        this.jdbc = jdbc;
        this.passwords = passwords;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        String email = environment.getProperty("BOOTSTRAP_ADMIN_EMAIL", "").strip().toLowerCase(Locale.ROOT);
        String password = environment.getProperty("BOOTSTRAP_ADMIN_PASSWORD", "");
        if (email.isEmpty() && password.isEmpty()) return;
        if (email.length() > 254 || !email.matches("[^\\s@]+@[^\\s@]+\\.[^\\s@]+")
                || password.isBlank() || password.length() < 12
                || password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new IllegalStateException("Invalid bootstrap administrator configuration");
        }
        jdbc.sql("LOCK TABLE account IN SHARE ROW EXCLUSIVE MODE").update();
        boolean existingAdmin = jdbc.sql("SELECT EXISTS (SELECT 1 FROM account WHERE role = 'ADMIN' AND NOT blocked)")
                .query(Boolean.class).single();
        if (existingAdmin) return;
        int inserted = jdbc.sql("""
                INSERT INTO account (id, email, display_name, password_hash, role)
                VALUES (:id, :email, 'Администратор', :hash, 'ADMIN')
                ON CONFLICT (email) DO NOTHING
                """).param("id", UUID.randomUUID()).param("email", email)
                .param("hash", passwords.encode(password)).update();
        if (inserted == 0) {
            throw new IllegalStateException("Bootstrap email already belongs to an account");
        }
    }
}
