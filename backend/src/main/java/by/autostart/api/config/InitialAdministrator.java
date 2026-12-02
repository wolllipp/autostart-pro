package by.autostart.api.config;

import by.autostart.api.repository.AccountRepository;

import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.UUID;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.env.Environment;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
class InitialAdministrator implements ApplicationRunner {
    private final Environment environment;
    private final AccountRepository repository;
    private final PasswordEncoder passwords;

    InitialAdministrator(Environment environment, AccountRepository repository, PasswordEncoder passwords) {
        this.environment = environment;
        this.repository = repository;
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
        repository.lockAccessChanges();
        boolean existingAdmin = repository.hasActiveAdministrator();
        if (existingAdmin) return;
        int inserted = repository.insertAdministrator(UUID.randomUUID(), email, passwords.encode(password));
        if (inserted == 0) {
            throw new IllegalStateException("Bootstrap email already belongs to an account");
        }
    }
}
