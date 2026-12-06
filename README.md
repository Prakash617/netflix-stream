# StreamFlix — Video Streaming Platform

A full-featured, Netflix-inspired video streaming web application built with **Next.js 14 (App Router)**, **TypeScript**, **Tailwind CSS**, **shadcn/ui**, and **Zustand**.

## Features

- **Dark Cinema UI (`#0a0a0c` / `#141414`)**: Full-bleed featured Hero Banner, horizontal touch-friendly scroll carousels (Continue Watching, Trending Now, Top 10 Today, New Releases, My List, Genre Rows), and hover-animated movie/TV cards with Play, My List, and Info overlays.
- **Navigation & Responsive Layout**: Fixed desktop sidebar (`Home`, `Search`, `My List`, `Top 10`, `Browse by Genre` + quick genre links), mobile slide-over hamburger drawer, sticky top bar with instant search, and user profile dropdown.
- **Rich Detail Modal**: Click any title or "More Info" to inspect synopses, cast, director, ratings, episode lists for series, and similar recommendations.
- **Custom HTML5 Video Player (`/watch/[id]`)**:
  - Play/Pause, ±10s skip, interactive seek bar with buffered indicator, volume slider & mute toggle, fullscreen mode, and keyboard shortcuts (`Space`/`K`, `J`/`L`/`←`/`→`, `M`, `F`).
  - Playback speed menu (`0.5x` – `2x`) and quality selector (`Auto`, `720p`, `1080p`, `4K`).
  - **Skip Intro** button during intro timestamps.
  - **Next Episode Auto-Play Countdown** overlay and in-player Episodes drawer for series.
  - Automatic watch progress syncing to **Continue Watching**.
- **Next.js API Backend (`/api/*`)**:
  - `GET /api/content` — catalog filtering by query, genre, type, trending, new releases, top 10, and sorting.
  - `GET /api/content/[id]` — title detail and related recommendations.
  - `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/session` — scrypt password hashing and HMAC-signed HttpOnly session cookies.
  - `GET/POST/DELETE /api/watchlist` — persistent favorites/My List.
  - `GET/POST/DELETE /api/watch-history` — persistent watch progress.

## Demo Account

Click **Demo Sign In** in the top bar or use these credentials on `/login`:

- **Email:** `demo@streamflix.io`
- **Password:** `demo1234`

## Getting Started

```bash
# 1. Install dependencies
npm install

# 2. Run the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Production Build

```bash
npm run build
npm run start
```

## Project Structure

```text
src/
├── app/
│   ├── api/
│   │   ├── auth/{login,logout,register,session}/route.ts
│   │   ├── content/route.ts
│   │   ├── content/[id]/route.ts
│   │   ├── watch-history/route.ts
│   │   └── watchlist/route.ts
│   ├── browse/page.tsx
│   ├── login/page.tsx
│   ├── my-list/page.tsx
│   ├── register/page.tsx
│   ├── search/page.tsx
│   ├── top-10/page.tsx
│   ├── watch/[id]/page.tsx
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── content/{ContentCard,ContentDetailDialog,ContentRow,HeroBanner}.tsx
│   ├── layout/{AppShell,Sidebar,TopBar}.tsx
│   ├── player/VideoPlayer.tsx
│   └── ui/{badge,button,card,dialog,dropdown-menu,input,scroll-area,separator,slider,toast,toaster}.tsx
├── data/seed.ts
├── hooks/use-toast.ts
├── lib/{auth,store,utils}.ts
├── store/useStreamStore.ts
└── types/index.ts
```
