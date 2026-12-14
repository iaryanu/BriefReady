# BriefReady — Bug and Risk Register

This register separates verified limitations from issues that may occur under certain conditions. It is based on the project code and the browser checks performed for this update; live Supabase and Vercel behaviour still needs testing.

## Verified current limitations

| Area | What can happen | Why / current state | Severity |
|---|---|---|---|
| Marketplace data | The Skill Market / Hiring Space can show fewer profiles/projects than the Supabase tables contain. | The UI currently initialises local seed data (15 recruiter profiles, 15 freelancer profiles, 15 sample briefs). The `listProjects()` bridge returns an empty array, so seeded normalized Supabase marketplace rows are not fetched into these views. | High |
| Supabase model | Shared demo state may sync while normalized marketplace rows are not fully reflected in the UI. | Shared demo saves a JSON workspace snapshot to `demo_workspace_state`; this is not yet normalized CRUD for profiles, projects, proposals and connections. | High |
| Skill matching | A skill can fail to match even when it is effectively the same skill. | Comparison currently uses exact lowercased skill names. For example, `JS` and `JavaScript`, or `ReactJS` and `React`, will not match unless the strings are canonicalised to the same label. | Medium |
| Skill confidence | A profile can score well even when its skill claims are self-reported. | Basic matching intentionally counts listed skills, per the agreed scope. Portfolio links are context only and do not verify proficiency. | Medium |
| Project quality score | A long but vague description may earn a higher score than it deserves. | The six category scores use deterministic text length, field presence and keyword heuristics, not a semantic review. | High |
| Quality score trust | A client can alter the submitted quality score in a modified request. | The API currently accepts the browser-supplied `qualityAssessment`; it does not recompute or validate the weighted scores on the server. | Medium |
| Local freelancer demo | A local profile can be lost when site data is cleared; it cannot be recovered on another device. | The individual freelancer demo is intentionally stored in browser local storage only. No Supabase backup or cross-device access is part of the agreed flow. | Medium |
| Local freelancer return flow | The app does not yet provide a polished selection to reopen the last local freelancer profile on a later visit. | A profile-specific storage key is assigned, but the startup flow initially loads the default store key and does not present a local-profile restore chooser. | Medium |
| Duplicate notifications | Multiple identical toasts should no longer stack while one is visible, but duplicate requests can still happen. | The toast function deduplicates display only; it does not debounce or cancel the underlying API calls. | Low |
| Recruiter profile | A recruiter profile editor is still absent. | It was discussed as a separate requested addition, but its fields and behaviour have not yet been agreed and implemented in this update. | Medium |

## Possible runtime / integration failures to test

1. **Supabase permissions or schema drift:** Shared demo login or workspace load/save can fail with 401/403/404 responses if the required tables, columns, grants or unique constraint differ from the expected schema.
2. **Concurrent shared-demo edits:** Because the shared workspace is saved as a whole JSON snapshot, two people editing at once can overwrite each other's later changes (last save wins).
3. **Supabase save failure:** The UI may show the current in-browser state even if the asynchronous shared workspace save fails. Watch for the cloud-save error toast and verify from a second device.
4. **Gemini quota / key / timeout:** Brief analysis, final project review or resume extraction can fail if the relevant key is missing, invalid, out of quota, or the model is temporarily unavailable.
5. **Resume parsing quality:** Scanned PDFs, complex columns, tables, unusual fonts or very long resumes can produce missing or misclassified profile fields. The extracted draft must be reviewed before saving.
6. **Browser storage quota/privacy mode:** Local freelancer profile saving may fail or be cleared by the browser, private mode, storage cleanup or a user clearing site data.
7. **Vercel stale deployment/cache:** A previous static `app.js` may be served until the new deployment and asset URL are live. This build includes a versioned script URL, but verify it after redeployment.
8. **Mobile dashboard layout:** The public homepage passed a 390px no-overflow check. The recruiter and freelancer dashboard screens still need dedicated mobile testing, especially Hiring Space candidate cards, forms and tables.
9. **Quality-score interpretation:** The quality score is advisory only. It does not prove that a brief is fair, feasible, legally compliant or commercially realistic.
10. **Publish gate:** The original six-of-eight rule still blocks publication below six populated fields. A high Project Quality Score does not override that rule; a low score does not block publication.

## Recommended next fixes

1. Load normalized Supabase recruiter/freelancer/project seed rows into the marketplace and remove the stub `listProjects()` implementation.
2. Move quality scoring to a shared server-side function and validate the supplied data; optionally add semantic evaluation only after deciding whether Gemini should be involved.
3. Add a skill alias/canonicalisation dictionary and optionally separate “listed skill” from “portfolio-linked skill” indicators.
4. Add an explicit local freelancer profile restore screen using a stored last-profile pointer, while keeping profiles local-only.
5. Add optimistic concurrency/version checking or row-level writes for shared workspace state.
6. Implement and test the recruiter Profile page after agreeing the fields and save behaviour.
7. Complete live end-to-end tests with Supabase, Gemini and Vercel, plus dashboard mobile regression tests.
