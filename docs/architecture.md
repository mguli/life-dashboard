# Architecture

Life Dashboard is a **local-first SPA** inside Next.js. All UI, state, CRUD logic, and persistence live in one client component (`app/page.tsx`). There is no backend or API layer.

## High-level overview

```mermaid
flowchart TB
  subgraph NextJS["Next.js App Router"]
    Layout["app/layout.tsx<br/>Metadata + Inter font + globals.css"]
    Page["app/page.tsx<br/>'use client' — entire app"]
    Layout --> Page
  end

  subgraph UI["UI Layer"]
    Header["Header<br/>Mini stats: weight, reading, jobs, revenue"]
    Nav["Sidebar Nav<br/>activeSection state"]
    FAB["FAB: Log Activity → Daily Log"]
    Sections["Conditional section views<br/>(10 sections)"]
    Page --> Header
    Page --> Nav
    Page --> Sections
    Page --> FAB
  end

  subgraph State["React State"]
    Active["activeSection: Section"]
    Data["data: DashboardData"]
    Hydrated["hydrated: boolean"]
    Drafts["Draft state<br/>taskDraft, logDraft, bookDraft, …"]
  end

  Page --> State

  subgraph Derived["Derived (useMemo)"]
    Stats["stats"]
    WeeklyLogs["weeklyLogs"]
    WeeklySummary["weeklySummary"]
    GroupedTasks["groupedTasks"]
  end

  Data --> Derived
  WeeklyLogs --> WeeklySummary

  subgraph Persist["Persistence"]
    LS[("localStorage<br/>key: life-dashboard-v1")]
  end

  Hydrated -->|"load on mount"| LS
  Data -->|"auto-save when hydrated"| LS

  subgraph Styling["Styling"]
    TW["tailwind.config.ts<br/>custom colors"]
    GC["globals.css<br/>.panel, .field, .primary-button"]
  end

  Layout --> Styling
  Page --> Icons["lucide-react icons"]
```

## Data model

All persisted data lives in a single `DashboardData` object — not separate storage keys per section.

```mermaid
erDiagram
  DashboardData ||--o{ Task : tasks
  DashboardData ||--o{ DailyLog : logs
  DashboardData ||--o{ Book : books
  DashboardData ||--o{ Podcast : podcasts
  DashboardData ||--o{ Job : jobs
  DashboardData ||--o{ TroveItem : trove

  Task {
    string id
    string pillar
    string title
    boolean done
    boolean priority
  }

  DailyLog {
    string id
    string date
    string weight
    boolean workoutDone
    string protein
    string readingChapter
    string podcastEpisode
    string jobApplications
    string rainbowTroveTask
  }

  Book {
    string id
    string title
    number totalChapters
    number completedChapters
  }

  Job {
    string id
    string company
    string role
    string status
  }

  TroveItem {
    string id
    string productIdea
    string stage
    number revenue
    string updatedAt
  }
```

### Pillars

Tasks are grouped under six pillars:

- Health
- Reading
- Podcasts
- Learning
- Job Hunt
- Rainbow Trove

Seven default starter tasks are seeded on first load (e.g. “Move your body”, “Hit protein target”).

## Navigation and sections

Navigation uses in-page section switching via `activeSection` — not Next.js file routes.

```mermaid
flowchart LR
  Nav["Sidebar buttons"] -->|setActiveSection| Active["activeSection"]

  Active --> Today
  Active --> DailyLog["Daily Log"]
  Active --> Health
  Active --> Reading
  Active --> Podcasts
  Active --> Learning
  Active --> JobHunt["Job Hunt"]
  Active --> RainbowTrove["Rainbow Trove"]
  Active --> WeeklyReview["Weekly Review"]
  Active --> Settings

  Today --> Tasks["data.tasks"]
  DailyLog --> Logs["data.logs"]
  Reading --> Books["data.books"]
  Podcasts --> PodcastsData["data.podcasts"]
  JobHunt --> Jobs["data.jobs"]
  RainbowTrove --> Trove["data.trove"]

  Health --> Logs
  Learning --> Books
  Learning --> PodcastsData
  Learning --> Stats["stats (derived)"]
  WeeklyReview --> WeeklySummary["weeklySummary (derived)"]
  Settings --> Reset["clear localStorage + starterData"]
```

| Section | Purpose |
| --- | --- |
| **Today** | Task hub, progress ring, Top 3 priorities |
| **Daily Log** | Cross-pillar daily entry (weight, protein, workout, etc.) |
| **Health** | Weight history, weekly workout/protein stats |
| **Reading** | Books with chapter progress |
| **Podcasts** | Episode log with completion and date |
| **Learning** | Read-only aggregate of reading, podcasts, and stats |
| **Job Hunt** | Company/role pipeline with status stages |
| **Rainbow Trove** | Product pipeline (Idea → Sold) and revenue |
| **Weekly Review** | 7-day accountability view with target bars |
| **Settings** | Reset all local data |

> **Note:** `app/health/page.tsx` exists but is empty and unused. The Health section is rendered inside `app/page.tsx`.

## State and persistence flow

```mermaid
sequenceDiagram
  participant Browser
  participant LS as localStorage
  participant React as page.tsx state
  participant Memo as useMemo
  participant UI as Section UI

  Browser->>React: Mount
  React->>LS: getItem("life-dashboard-v1")
  LS-->>React: JSON or null
  React->>React: setData(merged starterData)
  React->>React: setHydrated(true)

  React->>Memo: data.logs / data.tasks / …
  Memo-->>UI: stats, weeklyLogs, weeklySummary

  UI->>React: setData (add/edit/delete)
  React->>Memo: recompute derived values
  React->>LS: setItem (if hydrated)
  UI->>UI: re-render active section
```

### Hydration pattern

1. On mount, read `localStorage` and merge into `starterData`.
2. Set `hydrated = true` only after load completes.
3. Auto-save runs only when `hydrated` is true, avoiding SSR/hydration mismatches and overwriting stored data with defaults on first paint.

## Component structure

All section components and shared UI helpers live in `app/page.tsx` — there is no separate `components/` folder.

```mermaid
flowchart TB
  Home["Home (default export)"]

  Home --> TodaySection
  Home --> DailyLogSection
  Home --> HealthSection
  Home --> ReadingSection
  Home --> PodcastSection
  Home --> LearningSection
  Home --> JobSection
  Home --> RainbowTroveSection
  Home --> WeeklyReviewSection
  Home --> SettingsSection

  subgraph Shared["Shared UI helpers"]
    SectionHeader
    TrackerShell
    ProgressRing
    ProgressCard
    WeeklyReviewCard
    EntryList
    Meter
    Field
    MiniStat
  end

  TodaySection --> Shared
  DailyLogSection --> Shared
  HealthSection --> Shared
  ReadingSection --> Shared
  WeeklyReviewSection --> Shared
```

## Weekly data pipeline

Daily logs feed a rolling 7-day window used across Health, Daily Log, Learning, Today, and Weekly Review.

```mermaid
flowchart LR
  Logs["data.logs"] --> Filter["weeklyLogs<br/>filter last 7 days"]
  Filter --> Sum["weeklySummary<br/>workouts, protein, apps, …"]
  Trove["data.trove"] --> Sum
  Sum --> Cards["WeeklyReviewCard"]
  Sum --> Health
  Sum --> DailyLog
  Sum --> Learning
  Sum --> Today
```

### Weekly targets

| Metric | Target |
| --- | --- |
| Workouts | 4 |
| Applications | 5 |
| Reading chapters | 7 |
| Podcast episodes | 3 |
| Listings | 2 |

### Stale window edge case

`weeklyLogs` depends only on `[data.logs]`, not the current calendar date. If the tab stays open across midnight (or multiple days) without adding or editing logs, the 7-day cutoff does not advance until a refresh or a log change triggers a recompute.

Possible fix: add today's ISO date to the `useMemo` dependency array, or use an interval/hook to detect date rollover.

## Tech stack

| Layer | Files / tools |
| --- | --- |
| Framework | Next.js 14 App Router |
| Entry | `app/layout.tsx`, `app/page.tsx` |
| Styling | Tailwind + `tailwind.config.ts` + `app/globals.css` |
| Icons | `lucide-react` |
| Language | TypeScript |
| Storage | Browser `localStorage` (`life-dashboard-v1`) |
| Server | Minimal — client-only dashboard, no API routes |

### Custom design tokens

Tailwind extends a custom palette: `ink`, `paper`, `moss`, `clay`, `saffron`, `lagoon`, `berry`. Shared CSS classes in `globals.css`: `.panel`, `.field`, `.primary-button`, `.icon-button`, `.label`.

## Design principles

1. **Local-first** — all data stays in the browser; no sync or auth.
2. **Monolith page** — one client component owns state, CRUD, nav, and UI.
3. **Centralized state** — one `data` object; sections are views plus draft forms.
4. **Derived metrics** — `useMemo` for stats and weekly rollups.
5. **Pillar model** — tasks grouped by life areas; Daily Log ties pillars together.
6. **In-page routing** — `activeSection` instead of Next.js file routes.
