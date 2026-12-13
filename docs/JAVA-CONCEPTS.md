# Java concepts and viva guide

| Concept | Example in Aurelia |
| --- | --- |
| Classes, objects and constructors | `ShoppingCart` constructs a cart object from persisted `Line` records. The service constructors declare required collaborators. |
| Encapsulation and access modifiers | The cart’s map is `private final`. Callers use public operations, and they receive a sorted, unmodifiable list of immutable records. |
| Abstraction, interfaces and polymorphism | `PaymentMethod` defines a payment contract. `OrderService` depends on the interface and Spring supplies `CashOnDelivery`. |
| Inheritance and overriding | `CommerceException` extends `RuntimeException`. `CashOnDelivery` overrides the payment contract methods. |
| Overloading | The order-list service has an unfiltered customer overload and a version that accepts a status filter. |
| Generics and collections | `Map<Long, Line>` provides lookup by product ID. `ArrayList<Item>` collects checkout snapshots. A `Set<OrderStatus>` defines valid next states. `Listing<T>` supplies one typed REST pagination contract. |
| Iteration, streams and comparison | Enhanced `for` loops traverse `List` using its iterator in cart hydration and checkout. The cart’s Stream pipeline sorts by ID with `Comparator.comparingLong`. Pricing reduces amounts with `BigDecimal::add`. |
| Exceptions and validation | Constraint annotations validate DTO fields. Business exceptions carry HTTP statuses and the exception advice formats API errors. |
| Database connectivity and transactions | Hibernate persists the JPA catalogue and account entities. Spring’s `JdbcClient` uses JDBC to read and lock transactional rows with bound parameters. |

## Collections in the shopping bag

```java
private final Map<Long, Line> items = new HashMap<>();

Line previous = items.get(productId);
int combined = previous == null ? quantity : previous.quantity() + quantity;
items.put(productId, new Line(productId, combined));
```

The domain validates quantity before storing or replacing a line. The cart API loads one cart from the database, applies the domain operation, and saves the change. Sorting is deliberate because `HashMap` iteration order is unspecified.

## GST calculation

```java
BigDecimal gst = subtotal.multiply(ratePercent)
        .movePointLeft(2)
        .setScale(2, RoundingMode.HALF_UP);
```

A ₹1,000.00 subtotal at 18% GST yields ₹180.00 tax and ₹1,180.00 payable. The rate applies at the subtotal level. `BigDecimal` preserves base-ten decimal precision, and the same backend calculator is reused at checkout.

## Viva questions

**Why key the cart by product ID?** A product has one line in a customer's cart. Looking up that line is a direct map operation when adding or updating quantity.

**Why does the database also store cart items?** The map holds the domain state for an operation. The database persists the bag across requests and provides a lock for concurrent changes.

**How does the application prevent selling the last unit twice?** Checkout locks the cart and all products it is buying, reads current stock, and commits inventory and order changes together. The second checkout sees updated stock after the first transaction completes.

**How does a checkout retry avoid a duplicate?** The request includes a UUID unique within the customer’s order history. Under the cart lock, the service checks whether an order already exists for that UUID and returns it.

**How do you keep an old invoice accurate?** The order preserves the original item name, unit price, tax rate, and totals. Product edits affect future cart and checkout calculations.

**What happens when a customer cancels twice?** The first request transitions the locked order and restores inventory. The second reads the already cancelled status and returns the existing order.

**How does logout affect a JWT?** Logout increments the account’s session version. Subsequent requests carrying a token with the old version fail validation.
