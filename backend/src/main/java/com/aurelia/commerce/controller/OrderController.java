package com.aurelia.commerce.controller;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import com.aurelia.commerce.dto.CatalogueDtos.Listing;
import com.aurelia.commerce.dto.OrderDtos.*;
import com.aurelia.commerce.service.OrderService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@SecurityRequirement(name = "bearerAuth")
@RestController
@RequestMapping("/api/v1/orders")
public class OrderController {
    private final OrderService orders;

    public OrderController(OrderService orders) {
        this.orders = orders;
    }

    @PostMapping("/checkout")
    @ResponseStatus(HttpStatus.CREATED)
    Details checkout(@AuthenticationPrincipal Jwt token, @Valid @RequestBody Checkout form) {
        return orders.checkout(id(token), form);
    }

    @GetMapping
    Listing<OrderSummary> list(@AuthenticationPrincipal Jwt token, @RequestParam(defaultValue = "0") int page,
                               @RequestParam(defaultValue = "20") int size) {
        return orders.list(id(token), page, size);
    }

    @GetMapping("/{id}")
    Details get(@AuthenticationPrincipal Jwt token, @PathVariable long id) {
        return orders.get(id, id(token));
    }

    @PostMapping("/{id}/cancel")
    Details cancel(@AuthenticationPrincipal Jwt token, @PathVariable long id) {
        return orders.cancel(id, id(token));
    }

    private static long id(Jwt token) {
        return Long.parseLong(token.getSubject());
    }
}
