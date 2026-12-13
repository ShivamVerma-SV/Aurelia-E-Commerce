package com.aurelia.commerce.config;

import com.aurelia.commerce.service.AuthService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class AdminBootstrap {
    @Bean
    ApplicationRunner initialAdmin(AuthService auth, @Value("${aurelia.admin-email}") String email,
                                   @Value("${aurelia.admin-password}") String password) {
        return args -> {
            if (!email.isBlank() || !password.isBlank()) {
                if (email.isBlank() || password.isBlank()) {
                    throw new IllegalArgumentException("Set both ADMIN_EMAIL and ADMIN_PASSWORD to provision an administrator");
                }
                auth.provisionAdmin(email, password);
            }
        };
    }
}
