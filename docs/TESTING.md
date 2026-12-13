# Testing

## Verification results

| Layer | Result | Coverage |
| --- | --- | --- |
| Backend | 13 tests passed on MySQL 9.7.2 and H2 | JWT and BCrypt, OpenAPI and health, product search, cart and GST, checkout, concurrency, order ownership, cancellation and dashboard revenue |
| Angular | 7 tests passed | Shell, form validation, role guards, interceptor, cart HTTP updates, loading and errors, server-priced GST display |
| Browser | 2 Chromium tests passed | Responsive guest catalogue, role redirect, registration, checkout, order history and admin changes |
| Builds | Gradle bootable JAR and Angular production build succeeded | Java 25 and Angular 22 production compilation |

The MySQL concurrency test submits two checkouts for the last available unit. One request succeeds and the other receives a conflict, leaving one matching order and zero remaining stock. The cancellation test checks stock after calling the endpoint twice. Mockito verifies literal search wildcards and a stable sort, and MockMvc checks health and JWT scheme documentation.

## Repeat the backend checks

The standard Gradle test command uses a separate in-memory H2 database in MySQL mode.

```sh
cd backend
./gradlew test bootJar
```

To use MySQL instead, create a dedicated QA schema and a test user with privileges on only that schema. Point Spring’s test process at the schema and rerun the tests.

```sh
export SPRING_DATASOURCE_URL=jdbc:mysql://127.0.0.1:3306/aurelia_qa
export SPRING_DATASOURCE_USERNAME=aurelia_qa
# Set SPRING_DATASOURCE_PASSWORD in your shell from the local test credentials.
./gradlew test bootJar --rerun-tasks
```

The suite creates a test administrator, customer and catalogue fixtures. Use a separate QA schema from the one used for demonstrations.

## Repeat the browser checks

Start both services from [the setup guide](../README.md#run-locally) with a disposable local database and the administrator environment values configured. Use the default 18% GST and enough Field Bottle stock for two units.

```sh
set -a
. ./.env
set +a
cd frontend
npm ci
npm test -- --watch=false
npm run build
npx playwright install chromium
npm run test:e2e
```

Set `AURELIA_CHROMIUM_CHANNEL=chrome` to use a locally installed Chrome instead. Set `AURELIA_SCREENSHOTS` to a writable directory to capture the five live screens. The browser suite creates a test customer, places a COD order, and exercises admin product and category management. Traces for failed tests are local and can contain entered test data.
