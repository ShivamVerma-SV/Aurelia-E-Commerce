package com.aurelia.commerce.cart;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

public final class GstPricing {
    private final BigDecimal ratePercent;

    public GstPricing(BigDecimal ratePercent) {
        if (ratePercent.signum() < 0 || ratePercent.compareTo(BigDecimal.valueOf(100)) > 0) {
            throw new IllegalArgumentException("GST rate must be between 0 and 100 percent");
        }
        this.ratePercent = ratePercent.setScale(2, RoundingMode.UNNECESSARY);
    }

    public Totals calculate(List<BigDecimal> lineAmounts) {
        BigDecimal subtotal = lineAmounts.stream()
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(2, RoundingMode.HALF_UP);
        BigDecimal gst = subtotal.multiply(ratePercent)
                .movePointLeft(2)
                .setScale(2, RoundingMode.HALF_UP);
        return new Totals(subtotal, ratePercent, gst, subtotal.add(gst));
    }

    public record Totals(BigDecimal subtotal, BigDecimal gstRate, BigDecimal gst, BigDecimal total) {
    }
}
