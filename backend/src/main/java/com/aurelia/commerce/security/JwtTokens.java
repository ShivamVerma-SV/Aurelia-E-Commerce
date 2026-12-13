package com.aurelia.commerce.security;

import java.time.Instant;
import java.time.Duration;

import com.aurelia.commerce.entity.Account;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.stereotype.Component;

@Component
public class JwtTokens {
    public static final String ISSUER = "aurelia-commerce";
    private final JwtEncoder encoder;

    public JwtTokens(JwtEncoder encoder) {
        this.encoder = encoder;
    }

    public String issue(Account account) {
        Instant now = Instant.now();
        var claims = JwtClaimsSet.builder().issuer(ISSUER).subject(account.id().toString())
                .issuedAt(now).expiresAt(now.plus(Duration.ofHours(1)))
                .claim("role", account.role().name()).claim("version", account.tokenVersion()).build();
        return encoder.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims))
                .getTokenValue();
    }
}
