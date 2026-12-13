package com.aurelia.commerce.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "categories")
public class Category {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name;

    protected Category() {}

    public Category(String name) {
        rename(name);
    }

    public Long id() { return id; }
    public String name() { return name; }

    public void rename(String value) {
        name = value.strip();
    }
}
