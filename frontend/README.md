# ArcLight Frontend

This is the standalone React/TypeScript frontend used by the ArcLight novels platform. It was bootstrapped from the Lovable UI so we can iterate locally while pointing at our Django API.

## Tech stack
- Vite + React + TypeScript
- Tailwind CSS + shadcn/ui components
- React Router + React Query

## Getting started
```bash
cd frontend
npm install
cp .env.example .env    # adjust the API URL if your backend is elsewhere
npm run dev
```

`VITE_API_BASE_URL` defaults to `http://localhost:8000/api`, so when the Django backend is running you can reach it directly from the frontend. The Vite dev server also proxies `/api` calls to the backend (configured in `vite.config.ts`) so you can keep both servers on different ports without CORS headaches.

## Data flow
- Shared API helpers live in `src/lib/api.ts`.
- Reusable hooks in `src/hooks/useLibrary.ts` fetch novels, tags, and chapters through React Query.
- UI pages (`Index`, `Catalog`, `NovelDetail`, `ChapterReader`, `Dashboard`) now render the real API data instead of mock arrays.
- Components fall back to friendly empty states when the database has no content yet.

The original Lovable project remains in `arclight-novels-hub/` for design reference; this folder is the source of truth going forward.