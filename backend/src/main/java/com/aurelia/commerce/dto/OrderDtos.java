package com.aurelia.commerce.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import com.aurelia.commerce.cart.GstPricing.Totals;
import com.aurelia.commerce.enums.OrderStatus;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

public final class OrderDtos {
    private OrderDtos() {}

    public record Address(@NotBlank @Size(max = 100) String recipient,
                          @NotBlank @Pattern(regexp = "\\+?[0-9][0-9 ()-]{7,18}[0-9]") String phone,
                          @NotBlank @Size(max = 200) String addressLine,
                          @NotBlank @Size(max = 100) String city, @NotBlank @Size(max = 100) String state,
                          @NotBlank @Pattern(regexp = "[0-9]{6}") String postalCode) {}

    public record Checkout(@NotNull UUID requestKey, @NotNull @Valid Address address) {}
    public record ChangeStatus(@NotNull OrderStatus status) {}

    public record Item(long productId, String name, BigDecimal unitPrice, int quantity) {
        public BigDecimal amount() {
            return unitPrice.multiply(BigDecimal.valueOf(quantity));
        }
    }

    public record OrderSummary(long id, long customerId, String customerName, OrderStatus status, Instant createdAt,
                               Totals totals) {}
    public record Details(OrderSummary order, Address address, String paymentMethod, List<Item> items) {}

    public record Dashboard(long totalOrders, BigDecimal totalRevenue, long totalCustomers,
                            long totalProducts, long pendingOrders, long lowStockProducts) {}
}
