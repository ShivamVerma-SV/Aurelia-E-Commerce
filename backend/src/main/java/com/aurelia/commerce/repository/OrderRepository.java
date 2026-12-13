package com.aurelia.commerce.repository;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

import com.aurelia.commerce.cart.GstPricing.Totals;
import com.aurelia.commerce.dto.CatalogueDtos.Listing;
import com.aurelia.commerce.dto.OrderDtos.*;
import com.aurelia.commerce.enums.OrderStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.stereotype.Repository;

@Repository
public class OrderRepository {
    private static final String ORDERS = " FROM orders o JOIN users u ON u.id = o.user_id ";
    private static final String SUMMARY = "SELECT o.*, u.name AS customer_name " + ORDERS;
    private final JdbcClient db;

    public OrderRepository(JdbcClient db) {
        this.db = db;
    }

    public Optional<Long> findRequest(long customer, String requestKey) {
        return db.sql("SELECT id FROM orders WHERE user_id = :customer AND request_key = :key")
                .param("customer", customer).param("key", requestKey).query(Long.class).optional();
    }

    public long insert(long customer, Checkout form, String payment, Totals totals, List<Item> items) {
        var keys = new GeneratedKeyHolder();
        Address address = form.address();
        db.sql("""
                INSERT INTO orders (user_id, request_key, status, created_at, recipient, phone, address_line,
                    city, state, postal_code, payment_method, subtotal, gst_rate, gst, total)
                VALUES (:customer, :key, 'PENDING', :time, :recipient, :phone, :line, :city, :state,
                    :postal, :payment, :subtotal, :rate, :gst, :total)
                """).param("customer", customer).param("key", form.requestKey().toString())
                .param("time", Timestamp.from(Instant.now())).param("recipient", address.recipient().strip())
                .param("phone", address.phone()).param("line", address.addressLine().strip())
                .param("city", address.city().strip()).param("state", address.state().strip())
                .param("postal", address.postalCode()).param("payment", payment).param("subtotal", totals.subtotal())
                .param("rate", totals.gstRate()).param("gst", totals.gst()).param("total", totals.total())
                .update(keys, "id");

        long id = keys.getKey().longValue();
        for (Item item : items) {
            db.sql("""
                    INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity)
                    VALUES (:order, :product, :name, :price, :quantity)
                    """).param("order", id).param("product", item.productId()).param("name", item.name())
                    .param("price", item.unitPrice()).param("quantity", item.quantity()).update();
        }
        return id;
    }

    public Optional<Header> get(long id) {
        return db.sql(SUMMARY + "WHERE o.id = :id").param("id", id).query((row, unused) -> new Header(
                summary(row), new Address(row.getString("recipient"), row.getString("phone"),
                row.getString("address_line"), row.getString("city"), row.getString("state"),
                row.getString("postal_code")), row.getString("payment_method"))).optional();
    }

    public boolean lock(long id) {
        return db.sql("SELECT id FROM orders WHERE id = :id FOR UPDATE")
                .param("id", id).query(Long.class).optional().isPresent();
    }

    public List<Item> items(long order) {
        return db.sql("SELECT * FROM order_items WHERE order_id = :id ORDER BY product_id")
                .param("id", order).query((row, unused) -> new Item(row.getLong("product_id"),
                        row.getString("product_name"), row.getBigDecimal("unit_price"), row.getInt("quantity"))).list();
    }

    public Listing<OrderSummary> list(long customer, OrderStatus status, int page, int size) {
        String where = "WHERE (:customer = 0 OR o.user_id = :customer)";
        if (status != null) where += " AND o.status = :status";
        var result = db.sql(SUMMARY + where + " ORDER BY o.created_at DESC, o.id DESC LIMIT :size OFFSET :offset")
                .param("customer", customer).param("size", size).param("offset", (long) page * size);
        var count = db.sql("SELECT COUNT(*)" + ORDERS + where).param("customer", customer);
        if (status != null) {
            result.param("status", status.name());
            count.param("status", status.name());
        }
        long total = count.query(Long.class).single();
        return new Listing<>(result.query((row, unused) -> summary(row)).list(), page, size, total,
                (int) Math.ceilDiv(total, size));
    }

    public void updateStatus(long id, OrderStatus status) {
        db.sql("UPDATE orders SET status = :status WHERE id = :id")
                .param("status", status.name()).param("id", id).update();
    }

    public Dashboard dashboard() {
        return db.sql("""
                SELECT COUNT(*) AS orders,
                    COALESCE(SUM(CASE WHEN status = 'DELIVERED' THEN total ELSE 0 END), 0) AS revenue,
                    COUNT(CASE WHEN status = 'PENDING' THEN 1 END) AS pending,
                    (SELECT COUNT(*) FROM users WHERE role = 'CUSTOMER') AS customers,
                    (SELECT COUNT(*) FROM products) AS products,
                    (SELECT COUNT(*) FROM products WHERE active = TRUE AND stock <= 5) AS low_stock
                FROM orders
                """).query((row, unused) -> new Dashboard(row.getLong("orders"), row.getBigDecimal("revenue"),
                        row.getLong("customers"), row.getLong("products"), row.getLong("pending"),
                        row.getLong("low_stock"))).single();
    }

    private static OrderSummary summary(ResultSet row) throws SQLException {
        return new OrderSummary(row.getLong("id"), row.getLong("user_id"), row.getString("customer_name"),
                OrderStatus.valueOf(row.getString("status")), row.getTimestamp("created_at").toInstant(),
                new Totals(row.getBigDecimal("subtotal"), row.getBigDecimal("gst_rate"),
                        row.getBigDecimal("gst"), row.getBigDecimal("total")));
    }

    public record Header(OrderSummary summary, Address address, String payment) {}
}
