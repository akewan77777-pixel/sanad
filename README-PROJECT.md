# سند (Sanad) — منصة أكاديمية

Arabic-first academic platform for the Faculty of Commerce, Damietta University:
lectures, summaries, exams, results and an admin back office. Built with Next.js 15
(App Router), React 19, TypeScript and Tailwind, with a PostgreSQL database.

## What this archive contains

The complete application source: pages, components, API routes, styles, public assets
and configuration, plus `package.json` / `package-lock.json` and the database schema
in db/schema.sql (there are no migration files in this project).

## What it does not contain

- `node_modules/`, `.next/` and any build output
- `.git/` history
- Every secret: no `.env`, `.env.local`, keys, tokens, passwords or credentials.
  The app expects these as environment variables (database URL, mail/push keys,
  optional AI keys) which are supplied by whoever deploys it.

## Run it locally

```bash
npm install
npm run dev
```

Then open http://localhost:3000. A PostgreSQL database is required; set the
connection string in `.env.local` (see the variable names referenced in `src/lib/db.ts`)
and apply the SQL files in `db/` if present.
