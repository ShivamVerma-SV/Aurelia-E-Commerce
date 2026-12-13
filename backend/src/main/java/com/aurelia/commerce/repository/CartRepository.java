package com.aurelia.commerce.repository;

import java.util.List;

import com.aurelia.commerce.cart.ShoppingCart.Line;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class CartRepository {
    private final JdbcClient db;

    public CartRepository(JdbcClient db) {
        this.db = db;
    }

    public void lock(long customer) {
        db.sql("SELECT user_id FROM carts WHERE user_id = :customer FOR UPDATE")
                .param("customer", customer).query(Long.class).single();
    }

    public List<Line> items(long customer) {
        return db.sql("SELECT product_id, quantity FROM cart_items WHERE user_id = :customer")
                .param("customer", customer)
                .query((row, unused) -> new Line(row.getLong("product_id"), row.getInt("quantity"))).list();
    }

    public void save(long customer, Line item) {
        int count = db.sql("""
                UPDATE cart_items SET quantity = :quantity WHERE user_id = :customer AND product_id = :product
                """).param("customer", customer).param("product", item.productId())
                .param("quantity", item.quantity()).update();
        if (count == 0) {
            db.sql("""
                    INSERT INTO cart_items (user_id, product_id, quantity) VALUES (:customer, :product, :quantity)
                    """).param("customer", customer).param("product", item.productId())
                    .param("quantity", item.quantity()).update();
        }
    }

    public void remove(long customer, long product) {
        db.sql("DELETE FROM cart_items WHERE user_id = :customer AND product_id = :product")
                .param("customer", customer).param("product", product).update();
    }

    public void clear(long customer) {
        db.sql("DELETE FROM cart_items WHERE user_id = :customer").param("customer", customer).update();
    }
}
