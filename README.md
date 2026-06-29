# Life Dashboard

A local-first personal dashboard for daily momentum. Track tasks, health, reading, podcasts, job hunt progress, and Rainbow Trove projects — all stored in your browser.

## Stack

- Next.js 14 (App Router)
- TypeScript
- Tailwind CSS
- [lucide-react](https://lucide.dev/) icons

## Getting started

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

## Documentation

See the [docs](./docs/) folder:

- [Architecture](./docs/architecture.md) — system overview, data model, state flow, and diagrams
- [Docs index](./docs/README.md)

## Features

- **Today** — pillar-grouped tasks with Top 3 priorities and daily progress
- **Daily Log** — one entry spanning weight, protein, workouts, reading, podcasts, jobs, and trove
- **Weekly Review** — rolling 7-day stats against weekly targets
- **Local storage** — data persists under `life-dashboard-v1` in `localStorage`
- **Settings** — reset all dashboard data

## Project structure

```
app/
  layout.tsx      # Root layout, fonts, metadata
  page.tsx        # Entire client app (sections, state, CRUD)
  globals.css     # Tailwind + shared component classes
docs/
  README.md       # Documentation index
  architecture.md # Architecture reference
```
