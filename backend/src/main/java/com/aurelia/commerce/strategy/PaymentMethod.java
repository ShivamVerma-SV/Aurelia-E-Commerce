package com.aurelia.commerce.strategy;

public sealed interface PaymentMethod permits CashOnDelivery {
    String code();

    boolean collectedAtCheckout();
}
