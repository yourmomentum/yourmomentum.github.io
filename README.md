# Your Momentum

Big goals, tiny wins, good company. A web app (installable on phones as a PWA) for:

- **Goals** with yearly and monthly views and a slice helper. Each goal is a hill on the Focus page, and its mini milestones are the stops that move it to the top
- **Today's Top 3** micro-tasks with points, streaks and celebrations
- **Time-bound challenges** (3-day kickstart, 7/14/30-day sprints)
- **Text-only co-working rooms** (no video, ever): share an intent, focus with a timer, cheer others, check out honestly. Guests can join without an account; logging in saves sessions.
- **Scheduled sessions** with invite links (public or invite-only), RSVPs and calendar files
- **Badges**, a **Weekly Receipt**, a **monthly recap**, a heat map, a proof-of-work log and a **yearly Wrapped**

## Stack

- Vite + React + TypeScript, hosted on GitHub Pages (see `.github/workflows/deploy.yml`)
- Supabase for auth, Postgres (with Row Level Security) and Realtime presence/broadcast for live rooms
- Database schema: `supabase/migrations/`

## Develop

```bash
npm install
npm run dev
```

The Supabase URL and publishable key default to the production project and can be overridden with `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.
