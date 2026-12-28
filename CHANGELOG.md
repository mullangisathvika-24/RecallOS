# Changelog

## v1.0.0 (2026-12-28)
- Added voice capture and search workflow.
- Added memory export and Postgres-backed trackers.
- Enforced server-derived `owner_id` tenant isolation across routes.
- Configured PostgreSQL + `pgvector` with Alembic migrations.
- Added passing GitHub Actions CI (`pytest` for backend, `tsc` + `eslint` for mobile).
