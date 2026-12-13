# Technical decisions

## Workspace and versions

The project started in an empty Git checkout on `main`. The confirmed milestone repository is `ShivamVerma-SV/Aurelia-E-Commerce`. Local development used Java 25.0.3, Gradle 9.7.1, Node.js 26.5.0, npm 12.0.2, Angular 22.3.3, TypeScript 6.0.3 and MySQL 9.7.2. Spring Boot 4.2.0, SpringDoc 3.3.0, and the Spring-managed Hibernate, Connector/J and JUnit dependencies were installed and executed. [Angular compatibility](https://angular.dev/reference/versions), [Spring Boot requirements](https://docs.spring.io/spring-boot/system-requirements.html), [Gradle Java compatibility](https://docs.gradle.org/current/userguide/compatibility.html)

The machine had the MySQL 9.7.2 binaries and a cached Gradle 9.7.1 distribution. Verification used an isolated MySQL instance because the installed Docker daemon was offline. Docker Compose is an optional setup path. Flyway logged that MySQL 9.7 is newer than the version it had verified. The migration and test suite ran successfully on 9.7.2. [MySQL 9.7 release notes](https://dev.mysql.com/doc/relnotes/mysql/9.7/en/)

## Persistence and concurrency

JPA handles catalogue and account entities. Repositories that implement checkout, cancellation or reporting use Spring JDBC to make row-lock order, updates, and aggregate queries visible in the code. A cart row serializes mutations for one customer. Product rows are locked in product ID order during checkout. The order row serializes cancellation and status changes. Product versions stop stale admin forms from overwriting newer inventory.

The seven data tables cover accounts, categories, products, carts, cart lines, orders and order lines. The optional reviews table is reserved for a future feature.

## Security and payments

JWTs expire after one hour, and their signed account version is validated against the account row. Logout revokes prior tokens for that account. BCrypt hashes passwords and the bootstrap administrator comes from environment variables. The backend binds to loopback by default. The Angular development proxy keeps browser requests same-origin.

Cash on Delivery is the single payment method. Dashboard revenue includes delivered orders. The configurable GST rate defaults to 18% and applies uniformly to the subtotal for the academic demonstration. Stock tracks sellable units. Administrators soft-delete products through deactivation and can remove only unused categories.

## Frontend

Standalone routed pages and reactive forms keep the customer and administrator experiences easy to trace in a viva. Shared widgets use SCSS and native controls. Local artwork, fonts, and sample products make the demo independent of external image hosts.
