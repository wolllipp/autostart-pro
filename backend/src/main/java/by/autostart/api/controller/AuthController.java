package by.autostart.api.controller;

import by.autostart.api.dto.auth.CredentialsRequest;
import by.autostart.api.dto.auth.ProfileResponse;
import by.autostart.api.dto.auth.RegistrationRequest;
import by.autostart.api.dto.auth.SessionResponse;
import by.autostart.api.security.SessionPrincipal;
import by.autostart.api.service.AuthService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/auth")
class AuthController {

    private final AuthService auth;

    AuthController(AuthService auth) {
        this.auth = auth;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    ProfileResponse register(@Valid @RequestBody RegistrationRequest input) {
        return auth.register(input.email(), input.displayName(), input.password());
    }

    @PostMapping("/login")
    SessionResponse login(@Valid @RequestBody CredentialsRequest input) {
        return auth.login(input.email(), input.password());
    }

    @GetMapping("/me")
    ProfileResponse me(@AuthenticationPrincipal SessionPrincipal principal) {
        return principal.profile();
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void logout(@AuthenticationPrincipal SessionPrincipal principal) {
        auth.logout(principal);
    }
}
