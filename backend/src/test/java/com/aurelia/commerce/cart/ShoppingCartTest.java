package com.aurelia.commerce.cart;

import java.math.BigDecimal;
import java.util.List;
import java.util.NoSuchElementException;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class ShoppingCartTest {
    private final ShoppingCart cart = new ShoppingCart(List.of());
    private final GstPricing pricing = new GstPricing(new BigDecimal("18"));

    @Test
    void duplicateProductsIncreaseQuantityAndLinesFollowProductIdOrder() {
        cart.add(9, 2);
        cart.add(3, 1);
        cart.add(9, 3);
        assertEquals(List.of(new ShoppingCart.Line(3, 1), new ShoppingCart.Line(9, 5)), cart.lines());
    }

    @Test
    void updatesAndRemovesExistingLines() {
        cart.add(3, 1);
        cart.update(3, 4);
        assertEquals(List.of(new ShoppingCart.Line(3, 4)), cart.lines());
        cart.remove(3);
        assertEquals(List.of(), cart.lines());
        assertThrows(NoSuchElementException.class, () -> cart.update(3, 2));
    }

    @Test
    void rejectsInvalidQuantitiesWithoutChangingExistingItems() {
        cart.add(3, 98);
        assertThrows(IllegalArgumentException.class, () -> cart.add(3, 2));
        assertThrows(IllegalArgumentException.class, () -> cart.update(3, 0));
        assertThrows(IllegalArgumentException.class, () -> cart.add(9, -1));
        assertEquals(List.of(new ShoppingCart.Line(3, 98)), cart.lines());
    }

    @Test
    void calculatesSubtotalGstAndPayableAmountFromLineQuantities() {
        cart.add(3, 2);
        var totals = pricing.calculate(cart.lines().stream()
                .map(line -> line.amount(new BigDecimal("500.00")))
                .toList());
        assertEquals(new BigDecimal("1000.00"), totals.subtotal());
        assertEquals(new BigDecimal("180.00"), totals.gst());
        assertEquals(new BigDecimal("1180.00"), totals.total());
    }

    @Test
    void roundsGstHalfUpAcrossTheSubtotalAndHandlesAnEmptyCart() {
        assertEquals(new BigDecimal("0.05"), pricing.calculate(List.of(new BigDecimal("0.25"))).gst());
        assertEquals(new BigDecimal("0.00"), pricing.calculate(List.of()).total());
    }
}
