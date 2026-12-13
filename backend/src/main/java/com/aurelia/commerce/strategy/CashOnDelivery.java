package com.aurelia.commerce.strategy;

import org.springframework.stereotype.Component;

@Component
public final class CashOnDelivery implements PaymentMethod {
    @Override
    public String code() {
        return "COD";
    }

    @Override
    public boolean collectedAtCheckout() {
        return false;
    }
}
