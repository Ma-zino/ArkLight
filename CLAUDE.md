# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

ArcLight is an Arabic novels platform. It has two separate sub-projects:
- `backend/` — Django 5.2 + DRF REST API (port 8000)
- `frontend/` — React 18 + TypeScript + Vite SPA (port 8080)

## Development Commands

### Backend (run from `backend/`)
```bash
# Activate venv
.venv\Scripts\activate          # Windows
source .venv/bin/activate       # Unix

pip install -r requirements.txt
python manage.py migrate
python manage.py runserver       # http://localhost:8000
python manage.py createsuperuser

# Run tests
python manage.py test apps.accounts
python manage.py test apps.library
python manage.py test           # all
```

### Frontend (run from `frontend/`)
```bash
bun install
bun dev          # http://localhost:8080
bun build
bun lint
```

### Both services via PM2 (run from root)
```bash
pm2 start ecosystem.config.js
# Frontend: http://localhost:8080
# Backend API: http://localhost:8000
# Django Admin: http://localhost:8000/admin
```

## Architecture

### Backend
Django project config lives in `backend/arclight_api/` (settings, URLs, WSGI). All application logic is under `backend/apps/`:

- **`apps.accounts`** — Custom `User` model (`AbstractUser` + `role` field: admin/creator/reader, `display_name`). JWT auth via SimpleJWT. Endpoints: `POST /api/auth/register/`, `POST /api/auth/token/`, `POST /api/auth/token/refresh/`, `GET|PATCH /api/auth/profile/`.

- **`apps.library`** — Core content domain. Models: `Tag → Novel → Arc → Chapter` hierarchy, plus `Review` (one per user per novel). `Novel` is looked up by `slug`. `NovelViewSet` uses `NovelListSerializer` for list actions and `NovelDetailSerializer` for detail. Chapter content supports Arabic text. `IsAuthorOrAdmin` permission gates mutations; creators can only manage their own novels.

**API base**: `/api/auth/` and `/api/library/` (routed via DRF `DefaultRouter` for the library).

**Database**: Currently SQLite (`db.sqlite3` in `backend/`). The `.env.example` shows PostgreSQL vars (`POSTGRES_*`) for when you switch; the README describes that migration path.

**Media files**: Uploaded covers served from `/media/` in DEBUG mode.

### Frontend
React SPA bootstrapped with Vite + `@vitejs/plugin-react-swc`. The dev server proxies `/api` → `http://localhost:8000`.

**Routing** (`src/App.tsx`): `/`, `/catalog`, `/novel/:slug`, `/novel/:slug/chapter/:chapterId`, `/dashboard`, `/auth`.

**API layer** (`src/lib/api.ts`): A thin `fetch` wrapper (`api.get/post/patch/delete`). JWT tokens are stored in `localStorage` (`accessToken`, `refreshToken`) and injected via `Authorization: Bearer` headers automatically. Use `getMediaUrl()` to resolve backend media paths.

**Global contexts** (wrap the entire tree):
- `AuthContext` — manages JWT lifecycle and `UserProfile` state
- `LanguageContext` — Arabic (`ar`) is the default; switches `document.dir` to RTL/LTR automatically; exposes `t` for translations from `src/lib/translations.ts`
- `ThemeContext` — dark/light theme, persisted as `arclight-theme` in localStorage

**UI components**: shadcn/ui (`src/components/ui/`) built on Radix UI primitives + Tailwind CSS. Add new shadcn components with `bunx shadcn@latest add <component>`. The `@` alias resolves to `src/`.

**Data fetching**: TanStack Query (`@tanstack/react-query`) wraps `api.*` calls in pages/hooks under `src/hooks/useLibrary.ts` and `src/hooks/useAuth.ts`.

## Key Conventions

- Arabic content is primary; all UI strings should go through the `t()` helper from `useLanguage()`.
- New Django apps belong in `backend/apps/<name>/` and must be added to `INSTALLED_APPS` and wired into `arclight_api/urls.py`.
- Novel mutations require the `IsAuthorOrAdmin` permission and must call `ensure_user_can_edit()` in `perform_create`/`perform_update`.
- Frontend `.env` (`VITE_API_BASE_URL`) overrides the API base; defaults to `/api` (proxied by Vite in dev).
