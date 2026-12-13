package com.aurelia.commerce.entity;

import java.math.BigDecimal;

import jakarta.persistence.*;

@Entity
@Table(name = "products")
public class Product {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "category_id", nullable = false)
    private Category category;

    private String name;
    private String description;
    private String imageUrl;

    @Column(precision = 12, scale = 2)
    private BigDecimal price;

    private int stock;
    private boolean active;

    @Version
    private long version;

    protected Product() {}

    public Product(Category category, String name, String description, String imageUrl,
                   BigDecimal price, int stock, boolean active) {
        revise(category, name, description, imageUrl, price, stock, active);
    }

    public void revise(Category category, String name, String description, String imageUrl,
                       BigDecimal price, int stock, boolean active) {
        this.category = category;
        this.name = name.strip();
        this.description = description.strip();
        this.imageUrl = imageUrl.strip();
        this.price = price;
        this.stock = stock;
        this.active = active;
    }

    public Long id() { return id; }
    public Category category() { return category; }
    public String name() { return name; }
    public String description() { return description; }
    public String imageUrl() { return imageUrl; }
    public BigDecimal price() { return price; }
    public int stock() { return stock; }
    public boolean active() { return active; }
    public long version() { return version; }

    public void deactivate() {
        active = false;
    }
}
