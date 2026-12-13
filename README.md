# Aurelia

A local, full-stack e-commerce and order management application for a college Java FSD project. Customers can browse a catalogue, manage a shopping bag, see GST, place Cash on Delivery orders, and track or cancel eligible orders. Administrators manage products, categories, inventory, and order status.

**Problem statement** · E-commerce shopping cart with add, remove, quantity updates, total-price calculation, and GST using Java Collections.

| Layer | Stack |
| --- | --- |
| Storefront and admin | Angular 22, TypeScript 6, RxJS, SCSS |
| Server | Java 25, Spring Boot 4.2.0, Gradle 9.7.1, Spring MVC and Spring Security |
| Data | MySQL 9.7, Spring Data JPA, Hibernate, Spring JDBC, Flyway |
| Authentication | Signed JWT bearer sessions, BCrypt password hashes, customer and admin roles |
| Verification | JUnit 6, Angular Vitest, Playwright Chromium |

The shopping bag uses a `HashMap<Long, Line>` keyed by product ID. The backend computes the subtotal and GST with `BigDecimal`, rounds to two decimal places, and returns the amounts the UI displays. Checkout uses database locks and a request UUID to prevent overselling and duplicate orders.

## Run locally

Install Java 25, a Node.js release supported by Angular 22, npm, and either Docker with Compose or a local MySQL 9.7 server. The project was built with Node 26.5.0 and npm 12.0.2. The Gradle wrapper installs the pinned Gradle release.

1. Copy `.env.example` to `.env`. Choose separate values for `DB_PASSWORD` and `MYSQL_ROOT_PASSWORD`. Set `JWT_SECRET` to the output of `openssl rand -hex 32`. Add an `ADMIN_EMAIL` and `ADMIN_PASSWORD` if you want to use the admin interface. Shell-quote values containing special characters before sourcing the file.
2. Start MySQL from the repository root.

   ```sh
   docker compose up -d --wait mysql
   ```

   For a native MySQL installation, connect as a local administrator with `mysql --user=root --password` and run these statements with the password you chose for `DB_PASSWORD`.

   ```sql
   CREATE DATABASE aurelia_db;
   CREATE USER 'aurelia'@'127.0.0.1' IDENTIFIED BY '<local DB_PASSWORD>';
   GRANT ALL PRIVILEGES ON aurelia_db.* TO 'aurelia'@'127.0.0.1';
   ```

   Set `DB_URL` and `DB_USER` in `.env` if using different names or a different port. Flyway creates the tables and populates four sample products on first startup.

3. Start Spring Boot from the repository root.

   ```sh
   set -a
   . ./.env
   set +a
   cd backend
   ./gradlew bootRun
   ```

4. In a second terminal, start Angular.

   ```sh
   cd frontend
   npm ci
   npm start
   ```

| Local service | URL |
| --- | --- |
| Storefront | [localhost:4200](http://localhost:4200) |
| Administrator | [localhost:4200/admin](http://localhost:4200/admin) |
| Swagger UI | [localhost:8080/swagger-ui.html](http://localhost:8080/swagger-ui.html) |
| OpenAPI JSON | [localhost:8080/v3/api-docs](http://localhost:8080/v3/api-docs) |
| Backend health | [localhost:8080/actuator/health](http://localhost:8080/actuator/health) |

Use **Create an account** to make a demo customer with a unique email. The server provisions the administrator on first startup when both administrator environment variables are set. Log in with those local credentials. Restarting with the same administrator email leaves the existing password intact. Angular forwards `/api/v1` to the backend over its development proxy.

## Verify a checkout

Add two Field Bottles priced at ₹1,290 each. With the default 18% GST, the bag displays ₹2,580.00 subtotal, ₹464.40 GST, and ₹3,044.40 total. Place a Cash on Delivery order and check the order confirmation and stock. An administrator can confirm and ship the order. A customer can cancel while it is pending or confirmed, which restores the stock once.

## Build and test

```sh
(cd backend && ./gradlew test bootJar)
(cd frontend && npm ci && npm test -- --watch=false && npm run build)
```

See the [testing guide](docs/TESTING.md) for MySQL verification and end-to-end browser testing.

## Screenshots

![Aurelia storefront running locally](docs/screenshots/storefront.webp)

See the [live bag, order confirmation, and administrator screenshots](docs/UI-DESIGN.md#live-captures).

## Project team

Kumari Aditi, Shivi Tripathi, Kushagra Srivastava, and Shivam Verma.

## Project documentation

- [Architecture and API](docs/ARCHITECTURE.md)
- [Database and ER diagram](docs/ER-DIAGRAM.md)
- [UI design and screenshots](docs/UI-DESIGN.md)
- [Java concepts and viva questions](docs/JAVA-CONCEPTS.md)
- [Testing](docs/TESTING.md)
- [Technical decisions](docs/TECHNICAL-DECISIONS.md)
- [Team contributions](docs/TEAM-CONTRIBUTIONS.md)
- [Submission report](submission/Aurelia_Full_Stack_Java_Project_Report.pdf)
