package com.aurelia.commerce.repository;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import com.aurelia.commerce.exception.CommerceException;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class InventoryRepository {
    private final JdbcClient db;

    public InventoryRepository(JdbcClient db) {
        this.db = db;
    }

    public Map<Long, Stock> lock(List<Long> ids) {
        if (ids.isEmpty()) return Map.of();
        return db.sql("SELECT id, name, price, stock, active FROM products WHERE id IN (:ids) ORDER BY id FOR UPDATE")
                .param("ids", ids).query((row, unused) -> new Stock(row.getLong("id"), row.getString("name"),
                        row.getBigDecimal("price"), row.getInt("stock"), row.getBoolean("active"))).list()
                .stream().collect(Collectors.toMap(Stock::id, Function.identity()));
    }

    public void adjust(long product, int difference) {
        int changed = db.sql("""
                UPDATE products SET stock = stock + :difference, version = version + 1
                WHERE id = :id AND stock + :difference >= 0
                """).param("difference", difference).param("id", product).update();
        if (changed != 1) throw CommerceException.conflict("Inventory changed. Reload the cart and try again.");
    }

    public record Stock(long id, String name, BigDecimal price, int quantity, boolean active) {}
}
