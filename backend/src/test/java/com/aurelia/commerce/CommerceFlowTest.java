package com.aurelia.commerce;

import java.math.BigDecimal;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.stream.Stream;

import com.aurelia.commerce.service.AuthService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.HttpStatus;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.web.client.RestClient;
import tools.jackson.databind.JsonNode;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
class CommerceFlowTest {
    @LocalServerPort int port;
    @Autowired AuthService auth;
    private RestClient client;
    private String admin;

    @BeforeEach
    void prepare() {
        client = RestClient.create("http://127.0.0.1:" + port + "/api/v1");
        auth.provisionAdmin("manager@example.test", "manager-test-password");
        admin = client.post().uri("/auth/login")
                .body(Map.of("email", "manager@example.test", "password", "manager-test-password"))
                .retrieve().body(JsonNode.class).path("token").asString();
    }

    @Test
    void catalogueFiltersSortsAndAdminCanDeactivateProducts() {
        long category = category("Desk test");
        long other = category("Travel test");
        long product = product(category, "Test Desk Caddy", 400, 3);
        product(category, "Test Desk Tray", 600, 3);
        product(other, "Test Desk Case", 200, 3);

        var listing = get("/products/search?q={q}&category=" + category + "&sort=price-asc&size=1", "", "test desk");
        assertEquals(2, listing.path("totalItems").asInt());
        assertEquals(product, listing.path("items").get(0).path("id").asLong());
        assertEquals(0, get("/products/search?q={q}", "", "%test").path("totalItems").asInt());
        client.delete().uri("/admin/products/{id}", product).headers(headers -> headers.setBearerAuth(admin))
                .retrieve().toBodilessEntity();
        assertStatus(HttpStatus.NOT_FOUND, () -> get("/products/" + product, ""));
    }

    @Test
    void customerCartCheckoutOwnershipSnapshotsAndCancellation() {
        long category = category("Cart test");
        long product = product(category, "Test Canvas Bag", 500, 5);
        String customer = customer();
        String stranger = customer();

        post("/cart/items", customer, Map.of("productId", product, "quantity", 1));
        var cart = post("/cart/items", customer, Map.of("productId", product, "quantity", 1));
        assertEquals(2, cart.path("items").get(0).path("quantity").asInt());
        assertMoney("1000", cart.path("totals").path("subtotal"));
        assertMoney("180", cart.path("totals").path("gst"));
        assertMoney("1180", cart.path("totals").path("total"));
        assertStatus(HttpStatus.CONFLICT, () -> post("/cart/items", customer, Map.of("productId", product, "quantity", 4)));
        assertStatus(HttpStatus.BAD_REQUEST, () -> put("/cart/items/" + product, customer, Map.of("quantity", 0)));
        assertEquals(3, put("/cart/items/" + product, customer, Map.of("quantity", 3))
                .path("items").get(0).path("quantity").asInt());
        var removed = client.delete().uri("/cart/items/{id}", product).headers(headers -> headers.setBearerAuth(customer))
                .retrieve().body(JsonNode.class);
        assertTrue(removed.path("items").isEmpty());
        post("/cart/items", customer, Map.of("productId", product, "quantity", 2));

        var form = checkoutForm();
        var order = post("/orders/checkout", customer, form);
        long id = order.path("order").path("id").asLong();
        assertEquals(id, post("/orders/checkout", customer, form).path("order").path("id").asLong());
        assertEquals(3, get("/products/" + product, "").path("stock").asInt());
        assertTrue(get("/cart", customer).path("items").isEmpty());
        assertEquals(1, get("/orders", customer).path("totalItems").asInt());
        assertStatus(HttpStatus.NOT_FOUND, () -> get("/orders/" + id, stranger));
        assertStatus(HttpStatus.FORBIDDEN, () -> get("/admin/dashboard", customer));

        var revised = put("/admin/products/" + product, admin,
                productInput(category, "Revised Bag", 750, 3, 1L));
        assertEquals("Revised Bag", revised.path("name").asString());
        var historical = get("/orders/" + id, customer).path("items").get(0);
        assertMoney("500", historical.path("unitPrice"));
        assertEquals("Test Canvas Bag", historical.path("name").asString());

        assertEquals("CONFIRMED", put("/admin/orders/" + id + "/status", admin, Map.of("status", "CONFIRMED"))
                .path("order").path("status").asString());
        assertStatus(HttpStatus.CONFLICT, () -> put("/admin/orders/" + id + "/status", admin, Map.of("status", "DELIVERED")));
        post("/orders/" + id + "/cancel", customer, Map.of());
        post("/orders/" + id + "/cancel", customer, Map.of());
        assertEquals(5, get("/products/" + product, "").path("stock").asInt());
        assertEquals("CANCELLED", get("/admin/orders/" + id, admin).path("order").path("status").asString());
    }

    @Test
    void failedCheckoutLeavesCartIntactAndDeliveryCountsRevenue() {
        long category = category("Stock test");
        long product = product(category, "Test Bottle", 250, 1);
        String first = customer();
        String second = customer();
        for (String token : new String[]{first, second}) {
            post("/cart/items", token, Map.of("productId", product, "quantity", 1));
        }
        long id = post("/orders/checkout", first, checkoutForm()).path("order").path("id").asLong();
        assertStatus(HttpStatus.CONFLICT, () -> post("/orders/checkout", second, checkoutForm()));
        assertFalse(get("/cart", second).path("items").get(0).path("available").asBoolean());
        assertEquals(0, get("/orders", second).path("totalItems").asInt());
        var before = get("/admin/dashboard", admin).path("totalRevenue").decimalValue();
        for (String status : new String[]{"CONFIRMED", "SHIPPED", "DELIVERED"}) {
            put("/admin/orders/" + id + "/status", admin, Map.of("status", status));
        }
        assertStatus(HttpStatus.CONFLICT, () -> post("/orders/" + id + "/cancel", first, Map.of()));
        assertEquals(0, get("/admin/dashboard", admin).path("totalRevenue").decimalValue()
                .subtract(before).compareTo(new BigDecimal("295.00")));
    }

    @Test
    void simultaneousCheckoutsCannotBothPurchaseTheLastUnit() throws Exception {
        long category = category("Concurrent inventory test");
        long product = product(category, "Last available item", 200, 1);
        String first = customer();
        String second = customer();
        for (String token : new String[]{first, second}) {
            post("/cart/items", token, Map.of("productId", product, "quantity", 1));
            put("/cart/items/" + product, token, Map.of("quantity", 1));
        }

        var barrier = new CyclicBarrier(2);
        try (var workers = Executors.newVirtualThreadPerTaskExecutor()) {
            var attempts = Stream.of(first, second).map(token -> workers.submit(() -> {
                barrier.await(10, TimeUnit.SECONDS);
                try {
                    post("/orders/checkout", token, checkoutForm());
                    return 201;
                } catch (org.springframework.web.client.HttpStatusCodeException e) {
                    return e.getStatusCode().value();
                }
            })).toList();

            int a = attempts.get(0).get(15, TimeUnit.SECONDS);
            int b = attempts.get(1).get(15, TimeUnit.SECONDS);
            assertEquals(201, Math.min(a, b));
            assertEquals(409, Math.max(a, b));
        }
        assertEquals(0, get("/products/" + product, "").path("stock").asInt());
        assertEquals(1, get("/orders", first).path("totalItems").asInt()
                + get("/orders", second).path("totalItems").asInt());
    }

    private String customer() {
        return post("/auth/register", "", Map.of("name", "Demo Customer", "email", UUID.randomUUID() + "@example.test",
                "password", "local-test-password")).path("token").asString();
    }

    private long category(String name) {
        return post("/admin/categories", admin, Map.of("name", name + " " + UUID.randomUUID())).path("id").asLong();
    }

    private long product(long category, String name, int price, int stock) {
        return post("/admin/products", admin, productInput(category, name, price, stock, 0L)).path("id").asLong();
    }

    private Map<String, Object> productInput(long category, String name, int price, int stock, long version) {
        return Map.of("categoryId", category, "name", name, "price", price, "stock", stock, "imageUrl", "/images/bag.jpg",
                "description", "A sample product for integration tests.", "active", true, "version", version);
    }

    private Map<String, Object> checkoutForm() {
        return Map.of("requestKey", UUID.randomUUID(), "address", Map.of("recipient", "Demo Customer", "phone", "9876543210",
                "addressLine", "Demo apartment", "city", "New Delhi", "state", "Delhi", "postalCode", "110001"));
    }

    private JsonNode get(String path, String token, Object... variables) {
        return client.get().uri(path, variables).headers(headers -> {
            if (!token.isEmpty()) headers.setBearerAuth(token);
        }).retrieve().body(JsonNode.class);
    }

    private JsonNode post(String path, String token, Object body) {
        return send(client.post(), path, token, body);
    }

    private JsonNode put(String path, String token, Object body) {
        return send(client.put(), path, token, body);
    }

    private JsonNode send(RestClient.RequestBodyUriSpec request, String path, String token, Object body) {
        return request.uri(path).headers(headers -> {
            if (!token.isEmpty()) headers.setBearerAuth(token);
        }).body(body).retrieve().body(JsonNode.class);
    }

    private static void assertStatus(HttpStatus status, Runnable request) {
        var failure = assertThrows(org.springframework.web.client.HttpStatusCodeException.class, request::run);
        assertEquals(status, failure.getStatusCode(), failure.getResponseBodyAsString());
    }

    private static void assertMoney(String expected, JsonNode actual) {
        assertEquals(0, new BigDecimal(expected).compareTo(actual.decimalValue()));
    }
}
