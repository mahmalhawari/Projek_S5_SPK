# Agent Instructions — Backend LaptopRank IUQI

## Authority and scope

- This folder is the separate backend SOT. The existing root `docs/` and frontend remain a separate project and source of truth.
- Read `docs/prd.md`, `docs/implementation_plan.md`, and `docs/API_SPECH.md` before backend implementation.
- Do not infer backend implementation authorization from the existence of these documents. Wait for explicit authorization to implement the backend.
- Do not modify frontend files or root frontend SOT unless specifically requested.
- Do not add product scope beyond the backend SOT without explaining the change and waiting for approval.

## Required stack and data access

- Use JavaScript on Node.js LTS with Express.js.
- Use MySQL 8.0+ through `mysql2/promise`.
- Do not use an ORM or query builder.
- Write SQL explicitly and use parameterized prepared statements for every user-supplied value.
- Allowlist any dynamic table/column/order identifiers; placeholders cannot bind identifiers.
- Keep SQL in repositories/migrations, domain rules in domain/services, and HTTP mapping in controllers.

## Correctness

- Keep all SAW calculation and validation in one backend domain module.
- Use the exact criteria directions and weight convention in the backend PRD.
- Reject invalid/missing/non-finite values; never return `NaN` or `Infinity`.
- Preserve full precision for sorting and round only display values.
- Keep catalog filters separate from the ranking candidate set.
- Use stable IDs and stable source ordering for ties.
- Perform multi-row updates in transactions and roll back on failure.

## Security and operations

- Never commit secrets, real credentials, production data, or default admin passwords.
- Read database credentials, token secrets, and CORS origins from environment configuration.
- Store password hashes only; never log passwords, tokens, SQL credentials, or authorization headers.
- Require admin authentication for write operations.
- Return safe, consistent error responses; do not expose stack traces or SQL errors to clients.
- Do not silently ignore database, validation, or migration failures.

## Workflow

- Preserve unrelated/user changes.
- Add focused tests for behavior introduced or fixed.
- Run backend unit/integration tests and build/lint checks when implementation is authorized.
- Validate SQL on the supported MySQL version; do not claim it was executed if no database was available.
- Update the relevant backend SOT when an approved API/schema contract changes.
