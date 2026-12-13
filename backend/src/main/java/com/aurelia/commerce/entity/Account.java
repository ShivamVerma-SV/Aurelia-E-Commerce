package com.aurelia.commerce.entity;

import com.aurelia.commerce.enums.Role;
import jakarta.persistence.*;

@Entity
@Table(name = "users")
public class Account {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name;
    private String email;
    private String passwordHash;

    @Enumerated(EnumType.STRING)
    private Role role;

    private long tokenVersion;

    protected Account() {
    }

    public Account(String name, String email, String passwordHash, Role role) {
        this.name = name;
        this.email = email;
        this.passwordHash = passwordHash;
        this.role = role;
    }

    public Long id() { return id; }
    public String name() { return name; }
    public String email() { return email; }
    public String passwordHash() { return passwordHash; }
    public Role role() { return role; }
    public long tokenVersion() { return tokenVersion; }

    public void revokeTokens() {
        tokenVersion++;
    }
}
