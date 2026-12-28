---
trigger: always_on
---
- Use FastAPI, Pydantic v2, and async SQLAlchemy 2.0 (`asyncpg`).
- Keep routes in `app/routers/`, models in `app/models/`, schemas in `app/schemas/`.
- Return clean JSON errors; validate all inputs with Pydantic.