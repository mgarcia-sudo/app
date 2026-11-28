# Batchhouse

Batchhouse is a production log for a small team that works across more than one room. Staff sign in, pick a location, and record each batch step: date, lot number, product or strain, process stage, input weight, output weight, who did the work, and notes. Yield is output divided by input. The overview totals and charts read the same database, so an edit shows up for everyone else who is signed in.

The sample workspace is labeled demo data for Manny Reyes and the floor. Entries marked **Demo** are safe to edit. Rows you add yourself are kept when the demo set is reseeded.

## Demo logins

Every sample account uses the password `batchhouse`.

| Name | Email | Role |
| --- | --- | --- |
| Manny Reyes | manny@batchhouse.demo | Owner |
| Amina Cole | amina@batchhouse.demo | Staff |
| Luis Ortega | luis@batchhouse.demo | Staff |

Sample rooms:

| Location | Id | Kind |
| --- | --- | --- |
| Harbor Greenhouse | `loc_harbor` | Cultivation |
| Mission Dry Room | `loc_mission` | Post-harvest |
| Point Richmond Lab | `loc_richmond` | Processing |
| Eastmont Pop-up | `loc_eastmont` | Cultivation, paused |

A location-scoped log looks like this:

```text
/dashboard/production-log-editor?location=loc_harbor
```

`?location=all` opens every room at once. The location switcher writes that query, and it also remembers the last choice in a cookie.

## Run it locally

You need Node.js 20 or newer.

```bash
npm install
cp .env.example .env
```

Set `AUTH_SECRET` in `.env` to a long random string:

```bash
openssl rand -base64 32
```

Create the SQLite database and load the demo workspace:

```bash
npm run db:setup
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

`npm run db:setup` applies the Prisma migrations and seeds the demo users, rooms, and batches. Running `npm run db:seed` again deletes and recreates rows marked demo. Batches someone added in the app stay put.

Weights are grams. Dates follow the Pacific business day and are stored at noon UTC so the calendar day does not drift.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the app |
| `npm run build` | Generate the Prisma client and build |
| `npm start` | Serve the production build |
| `npm test` | Unit tests for yield, dates, and CSV |
| `npm run lint` | ESLint |
| `npm run db:seed` | Refresh demo rows |
| `npm run db:setup` | Migrate and seed |

## What you can do

- Sign in with email and password. Sessions last 14 days.
- Create, rename, pause, and (when a room has no batches) delete locations.
- Add, edit, and delete batch entries for a location. The table sorts, filters, and searches. The editor is a side panel, and the open entry is in the URL (`?edit=<id>` or `?new=1`).
- Read per-location and all-location totals for a date range: batch count, total output, and average yield weighted by input. Charts show output over time and yield by product for a single stage.
- Export the current log view as CSV.
- Owners can add or remove staff logins on the Team page.

This is an operations log. It is not a compliance system.

## Deploy on Vercel with Postgres

SQLite is for local development. The file does not persist on Vercel. Use hosted Postgres (Neon and Supabase both work) and switch Prisma to that database.

1. Create a Postgres database and copy its connection string.
2. In `prisma/schema.prisma`, change the datasource provider from `sqlite` to `postgresql`.
3. Delete `prisma/migrations`. Those SQL files were generated for SQLite and will not apply to Postgres.
4. Point `DATABASE_URL` at the new database and create a Postgres migration:

   ```bash
   npx prisma migrate dev --name init
   ```

   Commit the new `prisma/migrations` folder and the provider change.
5. In the Vercel project settings, set:

   - `DATABASE_URL` — the Postgres URL. If the host wants a pooled URL at runtime and a direct URL for migrations, use the direct URL for `prisma migrate` and the pooled URL for the app if your host documents that split.
   - `AUTH_SECRET` — a new random string, not the local one.

6. The build command is already `prisma generate && next build`. To apply migrations during deploy, set the build command to:

   ```bash
   prisma generate && prisma migrate deploy && next build
   ```

7. Seed the demo workspace once, from your machine, with the production URL:

   ```bash
   DATABASE_URL="postgres://..." AUTH_SECRET="unused-for-seed" npm run db:seed
   ```

8. Change the demo passwords (or remove those users) before anyone else uses the site. Add the real team from the Team page while signed in as an owner.

`npx prisma db push` is a shorter first-time alternative to step 4 if you do not need a committed migration yet. Prefer `migrate deploy` once the schema is shared.

## Project layout

- `prisma/schema.prisma` — users, locations, and batches
- `app/dashboard/production-log-editor` — the log
- `app/dashboard` — totals and charts
- `app/api/export` — CSV download
- `proxy.ts` — sends anonymous visitors to the sign-in page
