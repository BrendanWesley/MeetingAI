# MeetingAI local meeting history

History is off by default. Only a development server with `ENABLE_MEETING_HISTORY=true` and no Render environment mounts the routes. The browser uses Vite's same-origin development proxy. Keep both servers on loopback and do not share them through a public tunnel. Anyone with local access to this development API can access all saved meetings. There are no user accounts or per-user permissions.

## Supabase setup

1. Sign in at [Supabase](https://supabase.com/dashboard). Choose a separate development project on the Free plan or create one. Save its database password in a password manager. Use fictional transcripts during this phase.
2. Open **Connect** in the project dashboard. Select the PostgreSQL URI for **Session pooler** on port 5432. Copy the actual host and user including the project reference. This is the runtime `DATABASE_URL` for the persistent Express process on IPv4. Use `sslmode=verify-full`. For Supabase hosts the runtime uses the public CA in `backend/certs/supabase-root-2021.crt` and verifies the server certificate and hostname. Replace the bundled CA with the current certificate from Supabase Database Settings before expiry or if Supabase rotates the CA. Prisma migrations use a separate connection.
3. For Prisma migrations use the **Direct connection** on port 5432 as `DIRECT_URL`. When IPv6 is unavailable, use the **Session pooler** on port 5432 instead. Include `sslmode=require&schema=meetingai`. Keep existing URL parameters and use & to add more. Do not use the transaction pooler on port 6543 for migrations.
4. Append only the three history settings from [backend/.env.example](backend/.env.example) to your existing backend/.env. Substitute the project connection details and percent-encode special characters in the password component once. Set `ENABLE_MEETING_HISTORY=true`. Keep the existing Gemini key and port unchanged. No Supabase API key or frontend environment variables are needed. Do not paste full URLs into chat, source control or logs.
5. The development connection should own the tables created by the migration. Keep the `meetingai` schema out of Data API exposed schemas. The migration also enables RLS and revokes schema and table access for PUBLIC and the standard Supabase API roles. Never use Prisma db push in place of the SQL migration because it omits these security statements.

See [Supabase connection methods](https://supabase.com/docs/guides/database/connecting-to-postgres), [Prisma and Supabase](https://www.prisma.io/docs/orm/overview/databases/supabase) and [Supabase Data API security](https://supabase.com/docs/guides/api/securing-your-api).

## Run from the repository root

Stop previous development servers first. Use Node 22.13 or later within Node 22.

```sh
npm ci --prefix backend --include=dev
npm ci --prefix frontend --include=dev
npm run db:migrate --prefix backend
npm run dev --prefix backend
```

In a second terminal at the repository root run `npm run dev --prefix frontend`. Open http://localhost:5173/#history. The backend development command generates Prisma Client before startup. Restart the backend and reload the browser after changing the flag. Setting it to false disables access without deleting any stored data.

## Data flow

Analysis alone does not save a record. Save Meeting sends the exact edited text, title, optional filename, source type, analysis and a stable saveId. The server recalculates counts and evidence, ignores supplied verification flags and commits one nested Prisma write. Repeating the save for this analysis uses the same UUID. An independent analysis of the same transcript is a separate meeting. Meeting date stays null unless supplied as YYYY-MM-DD. The UI displays the save timestamp. Evidence offsets are UTF-16 indices with the end excluded. Relative deadlines stay as text.

Local API clients must include the header `X-MeetingAI: local`. All paths are under /api/meetings.

| Method | Path | Purpose |
| --- | --- | --- |
| POST | / | Save the analysis with a stable UUID saveId. Returns 201 for a new meeting and 200 for a repeat. |
| GET | / | List summaries and counts. Query parameters are search, page, limit (1–50), sort (asc or desc). |
| GET | /:id | Read a saved report and transcript without Gemini. |
| PATCH | /:id | Change only the title. |
| DELETE | /:id | Delete the meeting and cascade to its children. |

## Tests and deployment

Run `node --test backend/test/*.test.js` for offline checks. Run `MEETING_TEST_PORT=5000 node --test backend/test/*.test.js` with the development backend running against a separate test database for a real Gemini request and a save, read, rename and delete cycle using a fictional transcript.

Keep the existing Render root build command `npm run build` and start command `npm start`. This phase needs no database secrets or migrations on Render. Authentication, per-meeting ownership, authorization on every operation and a review of database roles must come before shared access. When that work is complete, use a limited runtime database role with appropriate RLS policies, a separate migration owner, a controlled migration step with DIRECT_URL and a Prisma generation step during build. Replace both the local-only server and frontend guards only after access-control tests pass.
