package com.aurelia.commerce.controller;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import com.aurelia.commerce.dto.CatalogueDtos.Listing;
import com.aurelia.commerce.dto.OrderDtos.*;
import com.aurelia.commerce.enums.OrderStatus;
import com.aurelia.commerce.service.OrderService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

@SecurityRequirement(name = "bearerAuth")
@RestController
@RequestMapping("/api/v1/admin")
public class AdminOrdersController {
    private final OrderService orders;

    public AdminOrdersController(OrderService orders) {
        this.orders = orders;
    }

    @GetMapping("/orders")
    Listing<OrderSummary> list(@RequestParam(required = false) OrderStatus status,
                               @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        return orders.list(0, status, page, size);
    }

    @GetMapping("/orders/{id}")
    Details get(@PathVariable long id) {
        return orders.get(id, 0);
    }

    @PutMapping("/orders/{id}/status")
    Details update(@PathVariable long id, @Valid @RequestBody ChangeStatus form) {
        return orders.changeStatus(id, form.status());
    }

    @GetMapping("/dashboard")
    Dashboard dashboard() {
        return orders.dashboard();
    }
}
