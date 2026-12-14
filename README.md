# BriefReady — Supabase-connected demo build

This build keeps the existing Next.js shell, legacy UI, burgundy visual system, cinematic intro and Gemini brief-analysis flow. It adds server-mediated Supabase demo sessions and cross-device workspace persistence.

## Supabase setup

1. Keep the existing initial schema and seed data already run in your Supabase project.
2. Run `supabase_demo_workspace_migration.sql` once in Supabase SQL Editor. It creates the private JSON workspace table used to preserve the current legacy demo workspace without exposing privileged writes to browser clients.
3. In Vercel → Project → Settings → Environment Variables, add:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (kept for the project configuration; privileged writes are server-side)
   - `SUPABASE_SERVICE_ROLE_KEY` (**server-only; do not prefix with NEXT_PUBLIC_ and do not commit it**)
   - `GEMINI_API_KEY`
   - `GEMINI_MODEL` (optional)
4. Redeploy after adding/changing variables.

The service-role key is used only inside Next.js route handlers. It bypasses RLS, so it must never be sent to the browser or committed to GitHub. Demo session routes validate the fixed shared demo IDs before loading/saving workspace state. Individual freelancer demos never call Supabase.

## Demo account behaviour

- Shared recruiter and freelancer demo buttons resolve the existing `demo_accounts` records. Both visitors use the same underlying profile/workspace, so changes sync across devices.
- `Create my own freelancer demo` creates an `individual_demo` profile and a random access code. The code is shown once; save it. `Already have an access code?` restores that profile on another device.
- Workspace snapshots are stored in `demo_workspace_state` by profile ID. This is a compatibility layer for the existing legacy app data model. The main normalized tables remain the source of the seeded community data; the current legacy workspace screens are being migrated to normalized records incrementally.

## Existing AI behaviour

`GEMINI_API_KEY` remains the brief-analysis key. The homepage now describes resume-to-profile as **coming soon**. It is planned only and is not implemented in this build. When implemented, it will use the separate `GEMINI_` environment variable requested for resume extraction, and users will review extracted details before saving. When implemented, it will use the separate `GEMINI_` environment variable requested for resume extraction, and users will review extracted details before saving.

## Local run

```bash
npm install
cp .env.example .env.local
npm run dev
```

## Important scope note

This build connects demo identity and the current workspace snapshot to Supabase so the shared demo and personal freelancer demo can persist across devices. It does not yet implement the full production authentication model, normalized CRUD for every marketplace entity, resume extraction, or a full end-to-end test against your live Supabase project. Those must be verified and completed before treating this as a production marketplace.

## Freelancer profile onboarding

The individual freelancer demo now offers two profile setup paths:
- **Fetch from resume:** upload a PDF (up to 8 MB). The server sends the PDF to Gemini using the separate `GEMINI_` environment variable and returns an editable profile draft.
- **Enter manually:** complete the same profile fields without AI.

The user must review and submit the profile before it is saved. The uploaded PDF is not persisted. The individual freelancer demo profile is stored in that browser's local storage only; it is not written to Supabase or synced to another device.

Configure `GEMINI_` in Vercel as a server-only environment variable with the separate resume-extraction key. Existing brief analysis continues to use `GEMINI_API_KEY`. After adding/changing environment variables, redeploy the app.
