package by.autostart.api.auth;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/auth")
class AuthController {
    record Registration(
            @NotBlank @Email @Size(max = 254) String email,
            @NotBlank @Size(max = 120) String displayName,
            @NotBlank @Size(min = 12, max = 72) String password) {}
    record Credentials(
            @NotBlank @Email @Size(max = 254) String email,
            @NotBlank @Size(max = 72) String password) {}

    private final AuthService auth;

    AuthController(AuthService auth) {
        this.auth = auth;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    AuthService.Profile register(@Valid @RequestBody Registration input) {
        return auth.register(input.email(), input.displayName(), input.password());
    }

    @PostMapping("/login")
    AuthService.Session login(@Valid @RequestBody Credentials input) {
        return auth.login(input.email(), input.password());
    }

    @GetMapping("/me")
    AuthService.Profile me(@AuthenticationPrincipal AuthService.Principal principal) {
        return principal.profile();
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void logout(@AuthenticationPrincipal AuthService.Principal principal) {
        auth.logout(principal);
    }
}
