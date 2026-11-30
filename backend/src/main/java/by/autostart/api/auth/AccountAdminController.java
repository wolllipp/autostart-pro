package by.autostart.api.auth;

import java.util.List;
import java.util.UUID;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/admin/users")
class AccountAdminController {
    record AccessChange(@NotNull AuthService.Role role, @NotNull Boolean blocked) {}

    private final AccountAdminService accounts;

    AccountAdminController(AccountAdminService accounts) {
        this.accounts = accounts;
    }

    @GetMapping
    List<AccountAdminService.User> list(@RequestParam(defaultValue = "") @Size(max = 254) String search,
            @RequestParam(defaultValue = "0") @Min(0) int offset,
            @RequestParam(defaultValue = "25") @Min(1) @Max(100) int limit) {
        return accounts.list(search, offset, limit);
    }

    @PatchMapping("/{id}/access")
    AccountAdminService.User changeAccess(@AuthenticationPrincipal AuthService.Principal actor,
            @PathVariable UUID id, @Valid @RequestBody AccessChange input) {
        return accounts.update(actor, id, input.role(), input.blocked());
    }
}
