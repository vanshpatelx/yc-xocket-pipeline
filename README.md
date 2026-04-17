# Xocket YC Pipeline App

Minimal React + Supabase dashboard for the YC LinkedIn outreach campaign.

## Stack
- **Vite + React + TypeScript** — fast dev server, simple build
- **Tailwind CSS** — utility styling, blue + white enterprise palette
- **Supabase** — existing project `xocket-linkedin-network` (people, companies, actions)
- **@dnd-kit** — Kanban drag-and-drop
- **Recharts** — dashboard charts

## Getting started

```bash
cd yc-pipeline-app
npm install
npm run dev
```

Open http://localhost:5173 and enter the passcode.

## Default passcode

`xocket2026` — stored in Supabase table `app_settings` (key `passcode`). Change it any time with:

```sql
UPDATE app_settings SET value = '"new-passcode-here"'::jsonb WHERE key = 'passcode';
```

## Pages

- **Dashboard** (`/`) — KPI tiles + pipeline-by-stage bar chart + YC batch donut + jump-to-task links
- **Kanban** (`/kanban`) — drag cards between Discovered → Invite Queued → Invite Sent → Connected
- **Today's Queue** (`/queue/today`) — everything active, sorted by priority
- **Send Requests / Check Acceptance / Send Intro DM / Follow-ups** — one focused queue per stage
- **All Contacts** (`/contacts`) — searchable + stage-filterable list of all 2,514 people
- **Contact detail** (`/contact/:id`) — full profile, update stage/priority/notes, timeline of touches

## Security note

This uses the Supabase **publishable (anon) key** exposed in the browser bundle. The passcode gate is a UX lock — anyone with the key can hit the DB directly. Fine for an internal team tool, not fine for anything sensitive. If you need real auth, swap `useAuth` for Supabase Auth (email magic links).

## Env

`.env.local` already contains the Supabase URL and publishable key for the `xocket-linkedin-network` project.

## Deploy

Any static host works (Vercel, Netlify, Cloudflare Pages). Build with `npm run build`, point the host at `dist/`.
# yc-xocket-pipeline
