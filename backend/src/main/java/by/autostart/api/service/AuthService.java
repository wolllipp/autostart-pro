package by.autostart.api.service;

import by.autostart.api.dto.auth.ProfileResponse;
import by.autostart.api.dto.auth.SessionResponse;
import by.autostart.api.exception.DomainException;
import by.autostart.api.model.AccountCredentials;
import by.autostart.api.model.AccountRole;
import by.autostart.api.repository.AccountRepository;
import by.autostart.api.security.SessionPrincipal;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {
    private final AccountRepository repository;
    private final PasswordEncoder passwords;
    private final SecureRandom random = new SecureRandom();
    private final String dummyHash;

    public AuthService(AccountRepository repository, PasswordEncoder passwords) {
        this.repository = repository;
        this.passwords = passwords;
        this.dummyHash = passwords.encode(newToken());
    }

    public ProfileResponse register(String email, String displayName, String password) {
        checkPasswordBytes(password);
        var profile = new ProfileResponse(UUID.randomUUID(), normalize(email), displayName.strip(), AccountRole.STUDENT);
        int inserted = repository.insertStudent(profile, passwords.encode(password));
        if (inserted == 0) {
            throw new DomainException(DomainException.Kind.CONFLICT, "Email already registered");
        }
        return profile;
    }

    @Transactional
    public SessionResponse login(String email, String password) {
        checkPasswordBytes(password);
        var account = repository.lockCredentials(normalize(email));
        boolean matches = passwords.matches(password, account.map(AccountCredentials::passwordHash).orElse(dummyHash));
        if (!matches || account.isEmpty() || account.get().blocked()) {
            throw new DomainException(DomainException.Kind.UNAUTHORIZED, "Invalid credentials");
        }
        String token = newToken();
        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);
        OffsetDateTime expiresAt = now.plusHours(1);
        repository.deleteExpiredSessions(account.get().id(), now);
        repository.insertSession(hash(token), account.get().id(), expiresAt);
        return new SessionResponse(token, expiresAt);
    }

    public Optional<SessionPrincipal> authenticate(String token) {
        String tokenHash = hash(token);
        return repository.findSession(tokenHash);
    }

    public void logout(SessionPrincipal principal) {
        repository.deleteSession(principal.tokenHash());
    }

    private String newToken() {
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private static String hash(String token) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                    .digest(token.getBytes(StandardCharsets.US_ASCII)));
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException(exception);
        }
    }

    private static String normalize(String email) {
        return email.strip().toLowerCase(Locale.ROOT);
    }

    private static void checkPasswordBytes(String password) {
        if (password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new DomainException(DomainException.Kind.BAD_REQUEST, "Password exceeds 72 UTF-8 bytes");
        }
    }
}
