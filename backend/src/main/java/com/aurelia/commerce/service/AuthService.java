package com.aurelia.commerce.service;

import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.UUID;

import com.aurelia.commerce.dto.AuthDtos.*;
import com.aurelia.commerce.entity.Account;
import com.aurelia.commerce.enums.Role;
import com.aurelia.commerce.exception.CommerceException;
import com.aurelia.commerce.repository.AccountRepository;
import com.aurelia.commerce.security.JwtTokens;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {
    private final AccountRepository accounts;
    private final JwtTokens tokens;
    private final PasswordEncoder encoder;
    private final JdbcClient db;
    private final String dummyHash;

    public AuthService(AccountRepository accounts, JwtTokens tokens, PasswordEncoder encoder, JdbcClient db) {
        this.accounts = accounts;
        this.tokens = tokens;
        this.encoder = encoder;
        this.db = db;
        this.dummyHash = encoder.encode(UUID.randomUUID().toString());
    }

    @Transactional
    public Session register(Register form) {
        String email = email(form.email());
        if (accounts.findByEmail(email).isPresent()) {
            throw CommerceException.conflict("An account already exists for this email.");
        }
        var account = accounts.save(new Account(form.name().strip(), email, hash(form.password()), Role.CUSTOMER));
        db.sql("INSERT INTO carts (user_id) VALUES (:id)").param("id", account.id()).update();
        return session(account);
    }

    @Transactional(readOnly = true)
    public Session login(Login form) {
        var account = accounts.findByEmail(email(form.email()));
        if (passwordBytes(form.password()) > 72
                || !encoder.matches(form.password(), account.map(Account::passwordHash).orElse(dummyHash))
                || account.isEmpty()) {
            throw new CommerceException(HttpStatus.UNAUTHORIZED, "Email or password is incorrect.");
        }
        return session(account.orElseThrow());
    }

    @Transactional(readOnly = true)
    public Profile me(long id) {
        return accounts.findById(id).map(Profile::of).orElseThrow();
    }

    @Transactional
    public void logout(long id) {
        db.sql("UPDATE users SET token_version = token_version + 1 WHERE id = :id").param("id", id).update();
    }

    @Transactional
    public void provisionAdmin(String email, String password) {
        String normalizedEmail = email(email);
        var existing = accounts.findByEmail(normalizedEmail);
        if (existing.isPresent()) {
            if (existing.get().role() != Role.ADMIN) {
                throw CommerceException.conflict("ADMIN_EMAIL already belongs to a customer account.");
            }
            return;
        }
        accounts.save(new Account("Aurelia Administrator", normalizedEmail, hash(password), Role.ADMIN));
    }

    private Session session(Account account) {
        return new Session(tokens.issue(account), Profile.of(account));
    }

    private String hash(String password) {
        if (password.length() < 8 || passwordBytes(password) > 72) {
            throw new IllegalArgumentException("Password needs at least 8 characters and must fit in 72 UTF-8 bytes.");
        }
        return encoder.encode(password);
    }

    private static int passwordBytes(String value) {
        return value.getBytes(StandardCharsets.UTF_8).length;
    }

    private static String email(String value) {
        return value.strip().toLowerCase(Locale.ROOT);
    }
}
