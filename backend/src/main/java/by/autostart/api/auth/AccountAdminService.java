package by.autostart.api.auth;

import java.util.List;
import java.util.Locale;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
class AccountAdminService {
    record User(UUID id, String email, String displayName, AuthService.Role role, boolean blocked) {}

    private final JdbcClient jdbc;

    AccountAdminService(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    List<User> list(String search, int offset, int limit) {
        return jdbc.sql("""
                SELECT id, email, display_name, role, blocked FROM account
                 WHERE strpos(lower(email), :search) > 0
                    OR strpos(lower(display_name), :search) > 0
                 ORDER BY email, id LIMIT :limit OFFSET :offset
                """)
                .param("search", search.strip().toLowerCase(Locale.ROOT))
                .param("limit", limit).param("offset", offset)
                .query(User.class).list();
    }

    @Transactional
    public User update(AuthService.Principal actor, UUID accountId, AuthService.Role role, boolean blocked) {
        lockAccessChanges();
        boolean currentAdmin = jdbc.sql("""
                SELECT EXISTS (
                    SELECT 1 FROM account a JOIN auth_session s ON s.account_id = a.id
                    WHERE a.id = :actor AND a.role = 'ADMIN' AND NOT a.blocked
                      AND s.token_hash = :hash AND s.expires_at > clock_timestamp()
                )
                """).param("actor", actor.profile().id()).param("hash", actor.tokenHash())
                .query(Boolean.class).single();
        if (!currentAdmin) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Administrator access required");
        }
        var previous = jdbc.sql("SELECT id, email, display_name, role, blocked FROM account WHERE id = :id FOR UPDATE")
                .param("id", accountId).query(User.class).optional()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Account not found"));
        if (previous.role() == role && previous.blocked() == blocked) {
            return previous;
        }
        if (previous.role() == AuthService.Role.ADMIN && !previous.blocked()
                && (role != AuthService.Role.ADMIN || blocked)) {
            boolean anotherAdmin = jdbc.sql("""
                    SELECT EXISTS (SELECT 1 FROM account WHERE role = 'ADMIN' AND NOT blocked AND id <> :id)
                    """).param("id", accountId).query(Boolean.class).single();
            if (!anotherAdmin) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "At least one active administrator is required");
            }
        }
        jdbc.sql("UPDATE account SET role = :role, blocked = :blocked WHERE id = :id")
                .param("role", role.name()).param("blocked", blocked).param("id", accountId).update();
        jdbc.sql("DELETE FROM auth_session WHERE account_id = :id").param("id", accountId).update();
        jdbc.sql("""
                INSERT INTO account_access_audit (actor_id, account_id, old_role, new_role, old_blocked, new_blocked)
                VALUES (:actor, :id, :oldRole, :newRole, :oldBlocked, :newBlocked)
                """).param("actor", actor.profile().id()).param("id", accountId)
                .param("oldRole", previous.role().name()).param("newRole", role.name())
                .param("oldBlocked", previous.blocked()).param("newBlocked", blocked).update();
        return new User(accountId, previous.email(), previous.displayName(), role, blocked);
    }

    private void lockAccessChanges() {
        jdbc.sql("LOCK TABLE account IN SHARE ROW EXCLUSIVE MODE").update();
    }
}
