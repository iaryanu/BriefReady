# BriefReady — Next.js + React + Gemini (No Database)

BriefReady is the existing HTML/CSS/JavaScript prototype upgraded into a Next.js App Router + React + TypeScript application. The existing visual design, maroon theme, animated rings, marketplace screens, team cards, skills, sample data and 75% project completeness rule are retained. The legacy UI is mounted as a client-side React component so the original experience is not lost in a rushed redesign.

## Stack

- **Next.js App Router + React + TypeScript** — app shell and server-side API routes.
- **Tailwind CSS 4** — available for future component-level styling; existing CSS design is retained.
- **Gemini API (`@google/genai`)** — request summarisation, missing-detail checks, ambiguity flags, clarifying questions and pre-publish review.
- **Vercel** — deployment target. Gemini calls run through Next.js route handlers.
- **No Supabase. No database. No external auth provider.**

## Important data behaviour (read this)

This version is intentionally database-free. Projects, profiles, proposals, comments, likes, saved items and local demo accounts are stored in the visitor's browser using `localStorage`. They persist in that browser but **are not shared between different users/devices and can be cleared with browser data**. A project published by one visitor will not automatically appear on another visitor's device. This is a front-end prototype, not a shared multi-user production marketplace.

The local sign-up/sign-in screen only creates a browser profile to let the demo switch recruiter/freelancer workspaces. It is not secure authentication: passwords are not verified by a server and must not be treated as real account security. Use the single demo entry for demonstrations.

## Requirements

- Node.js 22 or newer
- npm
- A Gemini API key from Google AI Studio

## Run locally

```bash
npm install
cp .env.example .env.local
```

Put your Gemini key in `.env.local`:

```env
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-3.5-flash-lite
```

Then run:

```bash
npm run dev
```

Open `http://localhost:3000`.

## Gemini features

### Request analysis

When a user analyses the original client request:

1. The existing local evidence analyser preserves source quotes and identifies confirmed/unclear/missing information.
2. The browser sends the original request to `POST /api/ai/analyze`.
3. The server calls Gemini to create a concise factual summary, identify missing details and ambiguities, and suggest clarifying questions.
4. Gemini does not invent project requirements or rewrite the source text.

### Before publishing

1. The app checks eight required project fields.
2. At least **6 of 8 fields (75%)** must be completed.
3. `POST /api/projects` repeats this check on the server, so bypassing the disabled browser button does not bypass the gate.
4. Gemini reviews the original request and structured fields for remaining gaps, contradictions, vague details and scope risks.
5. The returned project is saved to this browser's `localStorage` only after the Gemini review succeeds.

Gemini flags gaps; it does not silently fill them. The user remains responsible for checking the final brief.

## Deploy to Vercel

1. Extract this ZIP and open the project folder.
2. Commit the folder contents to a GitHub repository. Do not commit `.env.local`.
3. In Vercel, choose **Add New → Project** and import that GitHub repository.
4. Keep the framework preset as **Next.js** and root directory as the project root.
5. In **Project Settings → Environment Variables**, add:
   - `GEMINI_API_KEY` — required
   - `GEMINI_MODEL` — optional; defaults to `gemini-3.5-flash-lite`
6. Deploy. No Supabase project, database, SQL setup, or separate backend deployment is required.

After changing environment variables, redeploy the Vercel project.

## API routes

- `POST /api/ai/analyze` — Gemini request summary and gap review.
- `POST /api/projects` — server-side 75% completeness validation and Gemini pre-publish review. Returns a reviewed project to the browser; it does not save it to a server database.

## Project structure

```text
app/
  api/
    ai/analyze/route.ts
    projects/route.ts
  globals.css
  layout.tsx
  legacy-app.tsx
  legacy.css
  page.tsx
lib/
  gemini.ts
public/legacy/
  app.js
  rings.js
.env.example
```

## Security and limitations

- `GEMINI_API_KEY` is read only by server-side code. Never add it to a `NEXT_PUBLIC_` variable or browser JavaScript.
- This build does not provide server-side user authentication, shared persistence, or multi-device project sync.
- The AI routes are public endpoints in this database-free prototype. Add suitable rate limiting/abuse protection before exposing the API to significant public traffic.
- Project completeness is recalculated server-side; the 75% rule cannot be bypassed by editing the browser UI.

## Theme files

BriefReady keeps its original Burgundy & Buttercream appearance as the default. The homepage theme selector loads one independent stylesheet from `public/themes/`:

- `sky-blue.css` — Sky Blue & White
- `baby-pink.css` — Baby Pink & Soft Rose
- `teal-sage.css` — Teal & Sage

Each theme stylesheet imports `base.css` for the shared component/layout rules and then applies its own palette and component colours. The original `app/legacy.css` remains unchanged. Theme choice is held only in the current page session (not localStorage), so a full browser refresh returns to Burgundy. The existing ring animation code keeps its motion and changes its palette when a theme is selected.
