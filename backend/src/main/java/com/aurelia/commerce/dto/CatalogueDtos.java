package com.aurelia.commerce.dto;

import java.math.BigDecimal;
import java.util.List;

import com.aurelia.commerce.entity.Category;
import com.aurelia.commerce.entity.Product;
import jakarta.validation.constraints.*;
import org.springframework.data.domain.Page;

public final class CatalogueDtos {
    private CatalogueDtos() {}

    public record CategoryView(long id, String name) {
        public static CategoryView of(Category category) {
            return new CategoryView(category.id(), category.name());
        }
    }

    public record ProductView(long id, String name, String description, String imageUrl,
                              BigDecimal price, int stock, boolean active, long version, CategoryView category) {
        public static ProductView of(Product product) {
            return new ProductView(product.id(), product.name(), product.description(), product.imageUrl(),
                    product.price(), product.stock(), product.active(), product.version(), CategoryView.of(product.category()));
        }
    }

    public record Listing<T>(List<T> items, int page, int size, long totalItems, int totalPages) {
        public static <T> Listing<T> of(Page<T> page) {
            return new Listing<>(page.getContent(), page.getNumber(), page.getSize(),
                    page.getTotalElements(), page.getTotalPages());
        }
    }

    public record CategoryInput(@NotBlank @Size(max = 100) String name) {}

    public record ProductInput(@NotNull @Positive Long categoryId, @NotBlank @Size(max = 150) String name,
                               @NotBlank @Size(max = 2000) String description,
                               @NotBlank @Size(max = 500) @Pattern(regexp = "(?:https://[^\\s]+|/images/[a-zA-Z0-9._/-]+)") String imageUrl,
                               @NotNull @DecimalMin("0.01") @DecimalMax("99999.99") @Digits(integer = 5, fraction = 2) BigDecimal price,
                               @NotNull @Min(0) @Max(1000000) Integer stock, @NotNull Boolean active,
                               @PositiveOrZero Long version) {}
}
