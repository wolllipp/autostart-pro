package by.autostart.api.repository;

import by.autostart.api.dto.auth.AccountResponse;
import by.autostart.api.dto.auth.ProfileResponse;
import by.autostart.api.model.AccountCredentials;
import by.autostart.api.model.AccountRole;
import by.autostart.api.security.SessionPrincipal;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class AccountRepository {
    private final JdbcClient jdbc;

    public AccountRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public int insertStudent(ProfileResponse profile, String passwordHash) {
        return jdbc.sql("""
                INSERT INTO account (id, email, display_name, password_hash, role)
                VALUES (:id, :email, :name, :password, 'STUDENT')
                ON CONFLICT (email) DO NOTHING
                """)
                .param("id", profile.id()).param("email", profile.email())
                .param("name", profile.displayName()).param("password", passwordHash)
                .update();
    }

    public Optional<AccountCredentials> lockCredentials(String email) {
        return jdbc.sql("SELECT id, password_hash, blocked FROM account WHERE email = :email FOR UPDATE")
                .param("email", email)
                .query((row, index) -> new AccountCredentials(row.getObject("id", UUID.class),
                        row.getString("password_hash"), row.getBoolean("blocked")))
                .optional();
    }

    public void deleteExpiredSessions(UUID id, OffsetDateTime now) {
        jdbc.sql("DELETE FROM auth_session WHERE account_id = :id AND expires_at <= :now")
                .param("id", id).param("now", now).update();
    }

    public void insertSession(String tokenHash, UUID id, OffsetDateTime expiresAt) {
        jdbc.sql("INSERT INTO auth_session VALUES (:hash, :id, :expires)")
                .param("hash", tokenHash).param("id", id)
                .param("expires", expiresAt).update();
    }

    public Optional<SessionPrincipal> findSession(String tokenHash) {
        return jdbc.sql("""
                SELECT a.id, a.email, a.display_name, a.role
                  FROM auth_session s JOIN account a ON a.id = s.account_id
                 WHERE s.token_hash = :hash AND s.expires_at > CURRENT_TIMESTAMP AND NOT a.blocked
                """)
                .param("hash", tokenHash)
                .query((row, index) -> new SessionPrincipal(new ProfileResponse(
                        row.getObject("id", UUID.class), row.getString("email"),
                        row.getString("display_name"), AccountRole.valueOf(row.getString("role"))), tokenHash))
                .optional();
    }

    public void deleteSession(String tokenHash) {
        jdbc.sql("DELETE FROM auth_session WHERE token_hash = :hash")
                .param("hash", tokenHash).update();
    }

    public List<AccountResponse> search(String search, int offset, int limit) {
        return jdbc.sql("""
                SELECT id, email, display_name, role, blocked FROM account
                 WHERE strpos(lower(email), :search) > 0
                    OR strpos(lower(display_name), :search) > 0
                 ORDER BY email, id LIMIT :limit OFFSET :offset
                """)
                .param("search", search)
                .param("limit", limit).param("offset", offset)
                .query(AccountResponse.class).list();
    }

    public boolean isActiveAdministrator(UUID actorId, String tokenHash) {
        return jdbc.sql("""
                SELECT EXISTS (
                    SELECT 1 FROM account a JOIN auth_session s ON s.account_id = a.id
                    WHERE a.id = :actor AND a.role = 'ADMIN' AND NOT a.blocked
                      AND s.token_hash = :hash AND s.expires_at > clock_timestamp()
                )
                """).param("actor", actorId).param("hash", tokenHash)
                .query(Boolean.class).single();
    }

    public Optional<AccountResponse> lockAccount(UUID accountId) {
        return jdbc.sql("SELECT id, email, display_name, role, blocked FROM account WHERE id = :id FOR UPDATE")
                .param("id", accountId).query(AccountResponse.class).optional();
    }

    public boolean hasOtherAdministrator(UUID accountId) {
        return jdbc.sql("""
                    SELECT EXISTS (SELECT 1 FROM account WHERE role = 'ADMIN' AND NOT blocked AND id <> :id)
                    """).param("id", accountId).query(Boolean.class).single();
    }

    public void updateAccess(UUID accountId, AccountRole role, boolean blocked) {
        jdbc.sql("UPDATE account SET role = :role, blocked = :blocked WHERE id = :id")
                .param("role", role.name()).param("blocked", blocked).param("id", accountId).update();
    }

    public void deleteAccountSessions(UUID accountId) {
        jdbc.sql("DELETE FROM auth_session WHERE account_id = :id").param("id", accountId).update();
    }

    public void recordAccessChange(UUID actorId, UUID accountId, AccountRole oldRole, boolean oldBlocked, AccountRole role, boolean blocked) {
        jdbc.sql("""
                INSERT INTO account_access_audit (actor_id, account_id, old_role, new_role, old_blocked, new_blocked)
                VALUES (:actor, :id, :oldRole, :newRole, :oldBlocked, :newBlocked)
                """).param("actor", actorId).param("id", accountId)
                .param("oldRole", oldRole.name()).param("newRole", role.name())
                .param("oldBlocked", oldBlocked).param("newBlocked", blocked).update();
    }

    public void lockAccessChanges() {
        jdbc.sql("LOCK TABLE account IN SHARE ROW EXCLUSIVE MODE").update();
    }

    public boolean hasActiveAdministrator() {
        return jdbc.sql("SELECT EXISTS (SELECT 1 FROM account WHERE role = 'ADMIN' AND NOT blocked)")
                .query(Boolean.class).single();
    }

    public int insertAdministrator(UUID accountId, String email, String passwordHash) {
        return jdbc.sql("""
                INSERT INTO account (id, email, display_name, password_hash, role)
                VALUES (:id, :email, 'Администратор', :hash, 'ADMIN')
                ON CONFLICT (email) DO NOTHING
                """).param("id", accountId).param("email", email)
                .param("hash", passwordHash).update();
    }
}
