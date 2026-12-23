# VertexLearn LMS

React + TypeScript frontend and an Express + PostgreSQL API implementing the core requirements in `docs/vertexlearn_prd.md`.

## Run locally

1. Copy `backend/.env.example` to `backend/.env` and `frontend/.env.example` to `frontend/.env`. Add `REDIS_URL=redis://localhost:6379` to `backend/.env` for the shared auth rate limiter.
2. Run `docker compose up -d`. PostgreSQL loads `backend/seeders/00_load.sql` only on first initialization.
3. In `backend`, run `npm run dev`.
4. In `frontend`, run `npm run dev`.

The Premium Study Tools interaction is a local React modal only; it makes no requests and has no API/data contract.
