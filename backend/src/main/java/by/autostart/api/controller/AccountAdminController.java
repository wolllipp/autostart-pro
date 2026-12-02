package by.autostart.api.controller;

import by.autostart.api.dto.auth.AccessChangeRequest;
import by.autostart.api.dto.auth.AccountResponse;
import by.autostart.api.security.SessionPrincipal;
import by.autostart.api.service.AccountAdminService;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;

import java.util.List;
import java.util.UUID;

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

    private final AccountAdminService accounts;

    AccountAdminController(AccountAdminService accounts) {
        this.accounts = accounts;
    }

    @GetMapping
    List<AccountResponse> list(@RequestParam(defaultValue = "") @Size(max = 254) String search,
            @RequestParam(defaultValue = "0") @Min(0) int offset,
            @RequestParam(defaultValue = "25") @Min(1) @Max(100) int limit) {
        return accounts.list(search, offset, limit);
    }

    @PatchMapping("/{id}/access")
    AccountResponse changeAccess(@AuthenticationPrincipal SessionPrincipal actor,
            @PathVariable UUID id, @Valid @RequestBody AccessChangeRequest input) {
        return accounts.update(actor, id, input.role(), input.blocked());
    }
}
