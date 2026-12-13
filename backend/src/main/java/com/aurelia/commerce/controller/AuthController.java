package com.aurelia.commerce.controller;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import com.aurelia.commerce.dto.AuthDtos.*;
import com.aurelia.commerce.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {
    private final AuthService auth;

    public AuthController(AuthService auth) {
        this.auth = auth;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    Session register(@Valid @RequestBody Register form) {
        return auth.register(form);
    }

    @PostMapping("/login")
    Session login(@Valid @RequestBody Login form) {
        return auth.login(form);
    }

    @SecurityRequirement(name = "bearerAuth")
    @GetMapping("/me")
    Profile me(@AuthenticationPrincipal Jwt token) {
        return auth.me(Long.parseLong(token.getSubject()));
    }

    @SecurityRequirement(name = "bearerAuth")
    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void logout(@AuthenticationPrincipal Jwt token) {
        auth.logout(Long.parseLong(token.getSubject()));
    }
}
