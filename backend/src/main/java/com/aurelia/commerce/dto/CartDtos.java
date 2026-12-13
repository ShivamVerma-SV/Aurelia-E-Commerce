package com.aurelia.commerce.dto;

import java.math.BigDecimal;
import java.util.List;

import com.aurelia.commerce.cart.ShoppingCart;
import com.aurelia.commerce.cart.GstPricing.Totals;
import jakarta.validation.constraints.*;

public final class CartDtos {
    private CartDtos() {}

    public record Add(@Positive long productId, @Min(1) @Max(ShoppingCart.MAX_QUANTITY) int quantity) {}
    public record Update(@Min(1) @Max(ShoppingCart.MAX_QUANTITY) int quantity) {}

    public record Item(long productId, String name, String imageUrl, BigDecimal unitPrice, int quantity,
                       BigDecimal amount, int stock, boolean available) {}
    public record Summary(List<Item> items, Totals totals) {}
}
