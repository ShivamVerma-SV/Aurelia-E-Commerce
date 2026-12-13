# Architecture and API

```mermaid
flowchart LR
    Browser["Angular storefront and administration"]
    Proxy["Angular development proxy"]
    API["Spring MVC controllers and DTOs"]
    Security["Spring Security and JWT validation"]
    Services["Commerce services"]
    Domain["Collections cart, GST and order transitions"]
    Persistence["JPA repositories and Spring JDBC"]
    DB[("MySQL and Flyway")]
    Browser --> Proxy --> Security --> API --> Services
    Services --> Domain
    Services --> Persistence --> DB
```

The Angular standalone app lazy-loads customer and admin pages. Form inputs and route parameters are validated in the browser for usability. The API validates inputs independently and returns RFC 9457 problem details for validation, ownership and state conflicts. The HTTP interceptor attaches the bearer token only to the application API. Route guards direct each role to its own pages.

Spring MVC controllers expose request and response records. Services contain authorization-sensitive ownership checks, checkout orchestration, catalogue operations, and pricing. JPA maps accounts, categories, and products. Spring JDBC handles SQL row locks, transaction-oriented writes and reporting queries through the same data source and transaction manager.

## Order consistency

- Cart changes lock the customer’s cart row. Adding an existing product merges its quantity in the domain map.
- Checkout obtains the same cart lock, checks whether the customer has already used the UUID, and locks its products in ID order. It recalculates GST, snapshots names and unit prices, and writes the order, stock changes, and cart removal in one transaction.
- A cancellation locks the order before it reads its status and restores inventory. A repeated request returns the already cancelled order. The product version advances when stock changes, so an admin edit based on old stock is rejected.
- Customer order access includes the owner check and returns HTTP 404 when a customer requests another customer’s order.
- GST defaults to 18%. The application applies it once to the order subtotal and stores the rounded results and the rate with the order.

```mermaid
stateDiagram-v2
    [*] --> PENDING
    PENDING --> CONFIRMED
    PENDING --> CANCELLED
    CONFIRMED --> SHIPPED
    CONFIRMED --> CANCELLED
    SHIPPED --> DELIVERED
    DELIVERED --> [*]
    CANCELLED --> [*]
```

Dashboard revenue sums delivered orders including GST. Low stock means five or fewer units on an active product.

## API reference

The base is `/api/v1`. Pages use zero-indexed `page` and a positive `size`. Swagger UI generates details from the running application.

| Audience | Method | Path |
| --- | --- | --- |
| Public | POST | `/auth/register`, `/auth/login` |
| Signed in | GET / POST | `GET /auth/me`, `POST /auth/logout` |
| Public | GET | `/products`, `/products/search`, `/products/{id}`, `/categories` |
| Customer | GET / DELETE | `/cart` |
| Customer | POST | `/cart/items` |
| Customer | PUT / DELETE | `/cart/items/{productId}` |
| Customer | POST | `/orders/checkout`, `/orders/{id}/cancel` |
| Customer | GET | `/orders`, `/orders/{id}` |
| Admin | GET | `/admin/dashboard`, `/admin/products`, `/admin/products/{id}` |
| Admin | POST / PUT / DELETE | `POST /admin/products`, `PUT /admin/products/{id}`, `DELETE /admin/products/{id}` |
| Admin | POST / PUT / DELETE | `POST /admin/categories`, `PUT /admin/categories/{id}`, `DELETE /admin/categories/{id}` |
| Admin | GET / PUT | `GET /admin/orders`, `GET /admin/orders/{id}`, `PUT /admin/orders/{id}/status` |

Catalogue filters accept `q`, `category`, and `sort` with `newest`, `name`, `price-asc`, and `price-desc`. The admin product list additionally accepts `stock`. The order list for administrators accepts a `status` filter. Checkout takes a `requestKey` UUID and `address`. Product updates take the most recently read `version`.
