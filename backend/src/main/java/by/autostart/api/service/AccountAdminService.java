package by.autostart.api.service;

import by.autostart.api.dto.auth.AccountResponse;
import by.autostart.api.exception.DomainException;
import by.autostart.api.model.AccountCredentials;
import by.autostart.api.model.AccountRole;
import by.autostart.api.repository.AccountRepository;
import by.autostart.api.security.SessionPrincipal;

import java.util.List;
import java.util.Locale;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AccountAdminService {
    private final AccountRepository repository;

    public AccountAdminService(AccountRepository repository) {
        this.repository = repository;
    }

    public List<AccountResponse> list(String search, int offset, int limit) {
        return repository.search(search.strip().toLowerCase(Locale.ROOT), offset, limit);
    }

    @Transactional
    public AccountResponse update(SessionPrincipal actor, UUID accountId, AccountRole role, boolean blocked) {
        repository.lockAccessChanges();
        boolean currentAdmin = repository.isActiveAdministrator(actor.profile().id(), actor.tokenHash());
        if (!currentAdmin) {
            throw new DomainException(DomainException.Kind.FORBIDDEN, "Administrator access required");
        }
        var previous = repository.lockAccount(accountId)
                .orElseThrow(() -> new DomainException(DomainException.Kind.NOT_FOUND, "Account not found"));
        if (previous.role() == role && previous.blocked() == blocked) {
            return previous;
        }
        if (previous.role() == AccountRole.ADMIN && !previous.blocked()
                && (role != AccountRole.ADMIN || blocked)) {
            boolean anotherAdmin = repository.hasOtherAdministrator(accountId);
            if (!anotherAdmin) {
                throw new DomainException(DomainException.Kind.CONFLICT, "At least one active administrator is required");
            }
        }
        repository.updateAccess(accountId, role, blocked);
        repository.deleteAccountSessions(accountId);
        repository.recordAccessChange(actor.profile().id(), accountId, previous.role(), previous.blocked(), role, blocked);
        return new AccountResponse(accountId, previous.email(), previous.displayName(), role, blocked);
    }

}
