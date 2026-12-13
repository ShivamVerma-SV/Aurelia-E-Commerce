package com.aurelia.commerce.config;

import java.math.BigDecimal;

import com.aurelia.commerce.cart.GstPricing;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class PricingConfig {
    @Bean
    GstPricing gstPricing(@Value("${aurelia.gst-rate}") BigDecimal rate) {
        return new GstPricing(rate);
    }
}
