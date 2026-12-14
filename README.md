# BriefReady — Round 3 Improvements 2 & 3

This build is based on the latest `BriefReady_Icon_Alignment_Fix` source and keeps the existing burgundy visual system, cinematic intro, existing Smart Brief Completion flow, resume-to-profile onboarding, and 75% publication rule.

## What's included in this update

### Improvement 2 — Explainable Skill Matching

- Recruiter workspace: **Hiring Space** compares freelancer profiles against a recruiter-selected active brief.
- Freelancer workspace: **Skill Match** compares the freelancer's listed skills against open briefs.
- Both views show matched skills, missing skills, an overlap percentage, and portfolio examples/links where present.
- Matching uses basic exact skill-name overlap. It is not AI scoring and does not measure proficiency, availability, work quality or suitability. Synonyms and naming variations may not match automatically.
- Profile skill lists are editable and can be used for basic matching without a portfolio project. Portfolio evidence is shown separately as context.

### Improvement 3 — Project Quality Score

- Shown beside the structured brief fields before publication, and in the published brief details.
- Weighted categories: Requirement clarity 20%; Deliverable completeness 20%; Technical details 15%; Deadline information 15%; Budget information 15%; Acceptance criteria 15%.
- The score is advisory. It never blocks publication and the recruiter makes the final decision.
- The existing separate publication requirement remains unchanged: at least 6 of 8 structured fields (75%).
- The score is calculated by deterministic client-side field heuristics, not Gemini. Long or keyword-heavy text can score higher than its real-world quality deserves; use it as a prompt for review, not a formal quality guarantee.

### Homepage and UI polish

- Updated Quick Demo Manual and four-step flow to describe the quality score and skill matching.
- Updated the “Clarity you can trace” cards with both new features.
- Updated terminology from “verified skills” to “skills on profile” where the matching is self-reported.
- Made profile skills directly editable.
- Preserved the icon-centering CSS and added/retained consistent centered SVG treatment in square icon containers.
- Duplicate identical toast notifications are suppressed while the first matching toast is visible. This prevents repeated identical messages from stacking; it does not prevent duplicate network/API requests.
- Bumped the legacy script query string to reduce the chance of an old cached script being loaded after deployment.

## Current data and architecture limitations

- The skill marketplace currently renders a local seeded demo set of 15 recruiters, 15 freelancers and 15 sample projects. The previously seeded Supabase community rows (50 recruiters, 50 freelancers, 100 portfolio projects and 50 briefs) are **not yet loaded by the current marketplace UI**.
- The legacy `listProjects()` bridge currently returns an empty project array. Shared demo changes are persisted as a workspace JSON snapshot in `demo_workspace_state`; this is a compatibility layer, not normalized CRUD across all marketplace tables.
- The project quality assessment is calculated in the browser and passed to the projects API as part of the project payload. It is not independently recalculated/validated server-side yet.
- New individual freelancer demo profiles are local-browser-only by design. They do not sync to Supabase or another device. Clearing browser site data can remove them. The current local-profile flow assigns a profile-specific storage key but does not yet provide a polished “resume my last local profile” selection on future visits.
- A recruiter profile editor was discussed previously but is not part of this Round 3 update; it still needs its own agreed field set and implementation.
- Shared demo cross-device persistence still needs a real live test with your Supabase project and two separate browsers/devices.

## Environment variables

Use the same variables already described in `.env.example`:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (server-only; never prefix with `NEXT_PUBLIC_`)
- `GEMINI_API_KEY` (existing brief analysis/review)
- `GEMINI_MODEL` (optional)
- `GEMINI_` (separate server-only resume extraction key, as requested)

Never commit real secrets to GitHub. Add/update environment variables in Vercel and redeploy.

## Local run

```bash
npm install
cp .env.example .env.local
npm run dev
```

## Verification performed for this update

- `node --check public/legacy/app.js` passed.
- Chromium browser harness loaded the public homepage without JavaScript exceptions.
- Homepage displayed six Quick Demo Manual cards and six “Why BriefReady” feature cards.
- Recruiter Hiring Space rendered 15 local seeded freelancer profiles in the test harness.
- Freelancer Skill Match rendered 15 locally seeded open briefs in the test harness.
- Profile editor displayed an editable text input for skills.
- Project Quality Score updated live from field edits; a complete test brief returned 100/100 and displayed all six categories.
- Mobile homepage at 390px had no horizontal document overflow.
- The browser harness used a mocked demo-session bridge and local seed data. It did **not** verify live Supabase reads/writes, Gemini API calls, or a Vercel deployment.
- A full Next.js production build was not completed because `npm install` timed out while accessing the package registry; dependencies were not available in the working environment.
## Intro navigation fix

- Skip Intro and Enter BriefReady both close only the cinematic intro overlay.
- Closing the intro reveals the public homepage; it does not open a recruiter or freelancer workspace.
- A previously saved shared-demo session is no longer automatically restored during page boot. Visitors must explicitly choose a demo from the homepage.
- The legacy script query string was bumped to reduce stale-browser-cache issues.

