package com.aurelia.commerce.controller;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import com.aurelia.commerce.dto.CartDtos.*;
import com.aurelia.commerce.service.CartService;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@SecurityRequirement(name = "bearerAuth")
@RestController
@RequestMapping("/api/v1/cart")
public class CartController {
    private final CartService cart;

    public CartController(CartService cart) {
        this.cart = cart;
    }

    @GetMapping
    Summary get(@AuthenticationPrincipal Jwt token) {
        return cart.get(id(token));
    }

    @PostMapping("/items")
    Summary add(@AuthenticationPrincipal Jwt token, @Valid @RequestBody Add form) {
        return cart.add(id(token), form);
    }

    @PutMapping("/items/{productId}")
    Summary update(@AuthenticationPrincipal Jwt token, @PathVariable long productId, @Valid @RequestBody Update form) {
        return cart.update(id(token), productId, form);
    }

    @DeleteMapping("/items/{productId}")
    Summary remove(@AuthenticationPrincipal Jwt token, @PathVariable long productId) {
        return cart.remove(id(token), productId);
    }

    @DeleteMapping
    Summary clear(@AuthenticationPrincipal Jwt token) {
        return cart.clear(id(token));
    }

    private static long id(Jwt token) {
        return Long.parseLong(token.getSubject());
    }
}
