# Database design

```mermaid
erDiagram
    USERS ||--o| CARTS : owns
    USERS ||--o{ ORDERS : places
    CATEGORIES ||--o{ PRODUCTS : classifies
    CARTS ||--o{ CART_ITEMS : contains
    PRODUCTS ||--o{ CART_ITEMS : references
    ORDERS ||--|{ ORDER_ITEMS : contains
    PRODUCTS ||--o{ ORDER_ITEMS : references

    USERS {
        bigint id PK
        varchar email UK
        varchar name
        varchar password_hash
        varchar role
        bigint token_version
    }
    CATEGORIES {
        bigint id PK
        varchar name UK
    }
    PRODUCTS {
        bigint id PK
        bigint category_id FK
        varchar name
        varchar description
        varchar image_url
        decimal price
        int stock
        boolean active
        bigint version
    }
    CARTS {
        bigint user_id PK, FK
    }
    CART_ITEMS {
        bigint user_id PK, FK
        bigint product_id PK, FK
        int quantity
    }
    ORDERS {
        bigint id PK
        bigint user_id FK
        varchar request_key
        varchar status
        timestamp created_at
        varchar address_fields
        varchar payment_method
        decimal subtotal
        decimal gst_rate
        decimal gst
        decimal total
    }
    ORDER_ITEMS {
        bigint order_id PK, FK
        bigint product_id PK, FK
        varchar product_name
        decimal unit_price
        int quantity
    }
```

The order address fields are `recipient`, `phone`, `address_line`, `city`, `state`, and `postal_code`. The order table stores a unique `(user_id, request_key)`. Cart and order line tables use composite primary keys so a product appears at most once per cart or order.

Monetary fields use `DECIMAL(12,2)`. The tax rate is a percentage stored as `DECIMAL(5,2)`. Product names and prices are copied into order lines so editing a product leaves previous orders intact. Product deactivation preserves ID references. The category foreign key prevents removing a category still referenced by products.

Indexes cover catalogue access by active flag, category and price, customer order history by date, and order status. Foreign keys and check constraints enforce cross-table references and value ranges. See [the Flyway migration](../backend/src/main/resources/db/migration/V1__commerce_schema.sql) for the exact definitions.
