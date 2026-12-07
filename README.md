# Digital Certificate Verification System

React + TypeScript frontend foundation for the Global Institute of Hospitality certificate system. This phase connects the app to an existing Supabase project; it does not create or alter database tables.

## Run locally

1. Install Node.js 20 or later.
2. Install dependencies: `npm install`
3. Copy `.env.example` to `.env.local` and set your Supabase project URL and publishable/anon key.
4. Start the app: `npm run dev`
5. Check the production build: `npm run build`

Only use the Supabase publishable/anon key in the browser. Never use a `service_role` key in a `VITE_` variable or commit credentials.

## Current routes

- `/verify` — public entry point.
- `/verify/:token` — calls the `verify_certificate(p_token uuid)` RPC and displays the returned certificate fields.
- `/login` — administrator email/password sign-in, followed by a membership check in `public.admins`.
- `/admin` — authenticated workspace shell.

The frontend expects the verification RPC to return `certificate_number`, `student_name`, `course_name`, `qualification`, `start_date`, `end_date`, `issue_date`, `certificate_status`, and `revoked_reason` (one row or no rows). The supplied table schema by itself does not include that function.

## Database security prerequisite

The schema provided for the existing project describes table structure only. Before exposing this app, confirm that RLS is enabled on all four tables and that policies restrict student, course, and certificate writes/reads to explicitly registered administrators. The `admins` lookup needs a policy allowing an authenticated administrator to read only their own row. Anonymous users should have execute permission only on the narrowly scoped verification RPC, not direct access to student/certificate tables. This frontend is not a substitute for database-side authorization.

No SQL migration is included here to avoid recreating tables that already exist. Keep schema changes and policies managed in the existing Supabase project.
