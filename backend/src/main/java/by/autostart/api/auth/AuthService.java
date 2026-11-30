package by.autostart.api.auth;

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

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
class AuthService {
    enum Role { STUDENT, MANAGER, ADMIN }

    record Profile(UUID id, String email, String displayName, Role role) {}
    record Session(String accessToken, OffsetDateTime expiresAt) {}
    record Principal(Profile profile, String tokenHash) {}
    private record Account(UUID id, String passwordHash, boolean blocked) {}

    private final JdbcClient jdbc;
    private final PasswordEncoder passwords;
    private final SecureRandom random = new SecureRandom();
    private final String dummyHash;

    AuthService(JdbcClient jdbc, PasswordEncoder passwords) {
        this.jdbc = jdbc;
        this.passwords = passwords;
        this.dummyHash = passwords.encode(newToken());
    }

    Profile register(String email, String displayName, String password) {
        checkPasswordBytes(password);
        var profile = new Profile(UUID.randomUUID(), normalize(email), displayName.strip(), Role.STUDENT);
        int inserted = jdbc.sql("""
                INSERT INTO account (id, email, display_name, password_hash, role)
                VALUES (:id, :email, :name, :password, 'STUDENT')
                ON CONFLICT (email) DO NOTHING
                """)
                .param("id", profile.id()).param("email", profile.email())
                .param("name", profile.displayName()).param("password", passwords.encode(password))
                .update();
        if (inserted == 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email already registered");
        }
        return profile;
    }

    @Transactional
    public Session login(String email, String password) {
        checkPasswordBytes(password);
        var account = jdbc.sql("SELECT id, password_hash, blocked FROM account WHERE email = :email FOR UPDATE")
                .param("email", normalize(email))
                .query((row, index) -> new Account(row.getObject("id", UUID.class),
                        row.getString("password_hash"), row.getBoolean("blocked")))
                .optional();
        boolean matches = passwords.matches(password, account.map(Account::passwordHash).orElse(dummyHash));
        if (!matches || account.isEmpty() || account.get().blocked()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid credentials");
        }
        String token = newToken();
        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);
        OffsetDateTime expiresAt = now.plusHours(1);
        jdbc.sql("DELETE FROM auth_session WHERE account_id = :id AND expires_at <= :now")
                .param("id", account.get().id()).param("now", now).update();
        jdbc.sql("INSERT INTO auth_session VALUES (:hash, :id, :expires)")
                .param("hash", hash(token)).param("id", account.get().id())
                .param("expires", expiresAt).update();
        return new Session(token, expiresAt);
    }

    Optional<Principal> authenticate(String token) {
        String tokenHash = hash(token);
        return jdbc.sql("""
                SELECT a.id, a.email, a.display_name, a.role
                  FROM auth_session s JOIN account a ON a.id = s.account_id
                 WHERE s.token_hash = :hash AND s.expires_at > CURRENT_TIMESTAMP AND NOT a.blocked
                """)
                .param("hash", tokenHash)
                .query((row, index) -> new Principal(new Profile(
                        row.getObject("id", UUID.class), row.getString("email"),
                        row.getString("display_name"), Role.valueOf(row.getString("role"))), tokenHash))
                .optional();
    }

    void logout(Principal principal) {
        jdbc.sql("DELETE FROM auth_session WHERE token_hash = :hash")
                .param("hash", principal.tokenHash()).update();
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
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Password exceeds 72 UTF-8 bytes");
        }
    }
}
