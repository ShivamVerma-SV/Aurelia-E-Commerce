# Aurelia technical decisions

## Initial inspection

The project started in an empty Git checkout on `main`. The confirmed milestone repository is `ShivamVerma-SV/Aurelia-E-Commerce`. The local machine has Java 25.0.3, Node.js 26.5.0, npm 12.0.2, Angular CLI 22.2.0, the MySQL 9.7.2 client, and a cached Gradle 9.7.1 distribution. Docker is installed, with its daemon initially offline.

Spring Boot 4.2.0 supports Java 25 and Gradle 9.x. Angular 22 supports Node.js 26 and TypeScript 6.0. MySQL 9.7 is the target for local development.

## Implementation order

1. Spring Boot and Gradle foundation, then MySQL connectivity and schema.
2. Customer authentication, catalogue, Collections cart and GST pricing.
3. Transactional checkout, order lifecycle and administration.
4. Angular storefront and administration with typed API integration.
5. Build and integration checks, actual screenshots, documentation and project report.

Each independently verified milestone is eligible for a conventional commit and remote push. GitHub CLI was absent at inspection, and direct GitHub access initially failed DNS resolution. Verify the authenticated account and remote branch before the first push.
