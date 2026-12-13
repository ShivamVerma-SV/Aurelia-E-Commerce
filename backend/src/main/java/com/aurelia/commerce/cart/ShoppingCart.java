package com.aurelia.commerce.cart;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;

public final class ShoppingCart {
    public static final int MAX_QUANTITY = 99;
    public static final int MAX_LINES = 100;

    private final Map<Long, Line> items = new HashMap<>();

    public ShoppingCart(List<Line> existingItems) {
        for (Line line : existingItems) {
            if (items.containsKey(line.productId())) {
                throw new IllegalArgumentException("Duplicate product in stored cart");
            }
            add(line.productId(), line.quantity());
        }
    }

    public void add(long productId, int quantity) {
        validateQuantity(quantity);
        Line previous = items.get(productId);
        if (previous == null && items.size() >= MAX_LINES) {
            throw new IllegalArgumentException("A cart can contain at most " + MAX_LINES + " distinct products");
        }
        int combined = previous == null ? quantity : previous.quantity() + quantity;
        items.put(productId, new Line(productId, combined));
    }

    public void update(long productId, int quantity) {
        if (!items.containsKey(productId)) {
            throw new NoSuchElementException("Product is missing from the cart");
        }
        items.put(productId, new Line(productId, quantity));
    }

    public void remove(long productId) {
        items.remove(productId);
    }

    public void clear() {
        items.clear();
    }

    public List<Line> lines() {
        return items.values().stream()
                .sorted(Comparator.comparingLong(Line::productId))
                .toList();
    }

    private static void validateQuantity(int quantity) {
        if (quantity < 1 || quantity > MAX_QUANTITY) {
            throw new IllegalArgumentException("Quantity must be between 1 and " + MAX_QUANTITY);
        }
    }

    public record Line(long productId, int quantity) {
        public Line {
            if (productId < 1) {
                throw new IllegalArgumentException("Product ID must be positive");
            }
            validateQuantity(quantity);
        }

        public BigDecimal amount(BigDecimal unitPrice) {
            return unitPrice.multiply(BigDecimal.valueOf(quantity));
        }
    }
}
