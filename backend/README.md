# ArcLight Backend

A Django + DRF service that powers the ArcLight novels platform. It ships with authentication and the first slice of the library domain so the React frontend can consume real APIs while we expand the rest of the system.

## Getting started
1. `python -m venv .venv` and activate it (`.\.venv\Scripts\activate` on Windows).
2. `pip install -r requirements.txt`
3. Configure PostgreSQL (e.g. via Docker):
   ```bash
   docker run --name arclight-postgres -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=arclight -p 5432:5432 -d postgres:16
   ```
4. Copy `.env.example` to `.env` and adjust credentials if needed.
5. `python manage.py migrate`
6. `python manage.py runserver`

Create an admin user for manual testing via `python manage.py createsuperuser`.

> **Note:** Running management commands now requires a running PostgreSQL instance reachable at the host/port in your `.env`. SQLite is no longer used.

## Current apps
- **accounts** – custom `User` model with role metadata (admin, author, translator, reader) + registration/profile endpoints powered by JWT auth.
- **library** – catalog models (Tags, Novels, Arcs, Chapters) with REST endpoints for listing/searching novels and fetching chapter content.

## API blueprint & status

### Auth (DONE)
- `POST /api/auth/register/`
- `POST /api/auth/token/`, `POST /api/auth/token/refresh/`
- `GET/PATCH /api/auth/profile/`

### Library (IN PROGRESS)
- `GET /api/library/novels/` – catalog list with search + tags.
- `GET /api/library/novels/{slug}/` – detail view with arcs/chapters.
- `GET /api/library/chapters/?novel=slug` and `GET /api/library/chapters/{id}/` – chapter reader data.
- Mutations (`POST/PUT`) on these endpoints require auth and will power author dashboards.

### Upcoming
- Engagement: Comments & ratings per novel/chapter for interaction widgets.
- Translation workflow: Job queue and claim/submit APIs for translators.
- Reader tools: bookmarks, history, notifications.

Each upcoming module will live in its own Django app (e.g., `engagement`, `translations`) with serializers + permissions tied to the roles defined in `accounts`.