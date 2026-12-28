# RecallOS

[![CI](https://github.com/mullangisathvika-24/RecallOS/actions/workflows/ci.yml/badge.svg)](https://github.com/mullangisathvika-24/RecallOS/actions/workflows/ci.yml)
![Release](https://img.shields.io/badge/release-v1.0.0-blue)
![License](https://img.shields.io/badge/license-MIT-green)

**RecallOS** is a personal memory capture and semantic recall app built with **FastAPI**, **Expo (React Native)**, **PostgreSQL + `pgvector`**, and **Alembic**.

Capture voice or text notes, search them semantically, and ask natural-language questions that return grounded answers with **clickable source citations**—all protected by server-derived `owner_id` tenant isolation.

---

## Key Features

- **Voice & Text Memory Capture:** Record short voice notes directly from the mobile app, review and manually edit the generated transcript, and save to PostgreSQL with source tracking.
- **Semantic Search & Ask AI Recall:** Powered by `pgvector` embeddings to retrieve relevant memories and generate grounded answers with clickable **Sources** linking directly to `memory/[id]`. Includes no-match fallback handling to prevent hallucinations when no relevant memory exists.
- **Server-Derived Tenant Isolation:** Every API route enforces `owner_id` scoping on the server so memories and trackers from one owner never leak to another.
- **Postgres-Backed Trackers:** Built-in **Lessons** (with today-only lock) and **Habits** persistence.
- **Memory Export:** Export stored memories in structured format.
- **Automated CI Pipeline:** GitHub Actions runs on every push/PR to `main`:
  - **Backend:** Python syntax checks (`py_compile`) and `pytest`
  - **Mobile:** TypeScript strict check (`tsc --noEmit`) and ESLint (`npm run lint`)

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Backend API** | FastAPI, Pydantic, SQLAlchemy (`asyncio`), `asyncpg` |
| **Database & Vectors** | PostgreSQL, `pgvector`, Alembic migrations |
| **Mobile App** | Expo, React Native, TypeScript |
| **Testing & CI** | `pytest`, ESLint, TypeScript (`tsc`), GitHub Actions (Ubuntu) |

---

## Architecture & Repository Layout

```text
RecallOS/
├── .github/
│   └── workflows/
│       └── ci.yml          # Automated backend + mobile CI
├── backend/
│   ├── alembic/            # Database migrations
│   ├── app/
│   │   ├── api/            # Dependencies & routes (memories, sync, trackers)
│   │   ├── services/       # Embeddings, retrieval, and graph services
│   │   ├── db.py           # Async SQLAlchemy + pgvector setup
│   │   ├── main.py         # FastAPI entry point
│   │   ├── models.py       # Database models
│   │   └── schemas.py      # Pydantic schemas
│   ├── tests/              # pytest test suite
│   ├── alembic.ini
│   ├── docker-compose.yml  # Local PostgreSQL + pgvector service
│   └── pyproject.toml      # pytest pythonpath configuration
├── docs/
│   └── assets/             # Screenshots & CI proof images
├── mobile/
│   ├── src/                # Expo screens, components, theme, types
│   └── package.json
├── CHANGELOG.md
├── LICENSE
└── README.md
