# Account and saving rollout — 20 December 2026

Development reference: [HB account and saving standard](https://github.com/HephzibahBehulahHQ/HephzibahBehulahHQ-Brand-Rules/blob/main/global-accounts-and-trials/account-and-saving-standard.md). This product must not fetch another repository at runtime.

## Observed gaps

The existing native editor saves its project and custom-component bank under shared browser keys. Signing out or changing identities does not clear the working canvas and edit history. Existing cloud selection is account-scoped, but asynchronous operations also need an identity generation guard. These are implementation gaps, not completed privacy checks.

## Narrow database candidate

`20261220000500_adigunelectrocad_minimal_table_privileges.sql` changes table/column grants only for the existing `adigunelectrocad.projects`, `user_preferences` and `my_data` tables. Existing verified-session RLS must already exist. Authenticated owner CRUD stays available; public/anonymous direct grants and authenticated TRUNCATE/REFERENCES/TRIGGER are removed. No rows, Auth records, policies, storage buckets or other products change.

The isolated PGlite runner uses the committed verified-session predicate with controlled local claims/rows. It checks owner CRUD, mismatched and expired sessions, anonymous/cross-owner denial, actual TRUNCATE denial, column REFERENCES, and each retained service-role privilege. It performs zero provider queries/writes. This does **not** certify hosted two-account privacy.

Provider application is centrally reviewed and coordinated; do not replay baseline SQL. Root applied the independently reviewed exact SQL once to the existing provider as migration `20261220120207_adigunelectrocad_minimal_table_privileges` (SHA-256 `ed73b7031b12baa900d71a381551d1397e82f0318c13f83bd64b25e00d2ccf06`). Root post-verification confirmed all three restrictive policies, authenticated/service-role CRUD and anonymous column denial. Do not replay it. This agent performed no provider writes.

## Acceptance still pending

Native account-switch/reset, same-browser A/B visibility, guest consent, named manual save destinations, native files, actual backend profile/avatar support, and real two-account hosted verification remain pending for this product. Preserve native components, terminal topology, simulation, Undo/Redo and JSON compatibility throughout.

## Current account/workspace increment under review

The candidate replaces the shared project/custom-component keys with verified-owner namespaces; legacy unassigned records remain quarantined. Each document receives a fresh guest nonce. Guest transfer requires this same document's explicit pre-sign-in choice and a second confirmation after server verification. Logout, peer ownership changes and expiry invalidate outstanding callbacks and blank native project/history, selection, simulation, cloud selection and assistant state while preserving separately namespaced recovery. Browser/profile filesystem access is outside this UI isolation boundary.

Manual Save, File Save and Ctrl/Cmd+S share a compact name and destination dialog. Browser projects use acknowledged IndexedDB transactions and native project IDs. Cloud saves use the existing server/RLS-protected project table with captured owner/session authority. Native file saving calls the genuine Save As API directly from a user gesture when supported; otherwise it requests a download and does not claim confirmed disk storage. Cancellation preserves the working project. Renaming retains identity; a separate copy requires explicit choice. Guest and expired-guest export do not silently create a browser/cloud save.

Root installed `20261220125633_adigunelectrocad_session_lifecycle` exactly once (SQL SHA-256 `d05ed9b50abf7f1ef9146fd7bef2de26bf71a571040b258e690ec871f66f1d31`). The authenticated public functions return verified owner/session epoch/server deadline and revoke only the caller's current product session. Native operations capture actual server identity, provider session epoch and a conservative monotonic deadline. Tokens remain operation-local memory and never enter native files or review evidence. Background/BFCache documents suspend before revalidation; absent authority fails closed. No child-agent provider writes were performed.

Validation so far: 113 native Vitest files / 11,456 assertions passed; two account Worker tests passed; typecheck/build passed. Controlled real-browser native flows passed name/rename retaining UUID, actual IndexedDB acknowledgement, Save As invocation/stream close using a test picker, cancellation without fallback, real downloaded native bytes, cloud transport with a controlled service fixture, same-browser A logout then B's empty project list, and a contained 320×568 account popup. These are isolated functional tests, **not** hosted two-account privacy acceptance. Foreground suspension/revalidation and B’s deliberate native-file import also passed. Complete four-language/layout adverse-condition acceptance remains in progress.

## Release authority and gates

The owner's 24-product rollout and the 20 December account-and-saving standard define this proposed scope. They do not convert the earlier 17 December cinematic-only record into account approval. The existing cinematic release validator and its receipt remain unchanged. Current CI requires account Worker/review-helper Node checks, canonical gate reporting, the exact cinematic-only helper, all native Vitest tests, build and the actual cinematic/browser verification. The Cloudflare production publisher independently verifies those checks, serializes publication with cancellation disabled, rejects stale main SHAs and verifies the live release marker. New account source requires independent review and a valid current release path before publication; no stale approval is reused.

Still pending: real two-account hosted privacy and interactive owner review, actual profile/avatar backend/UI support, full four-language accessibility acceptance and complete session/cross-tab adverse-condition coverage. None is marked passed by this candidate or by the installed schema-only migrations.

Reproduce the controlled native journey with an isolated local server: `npm run dev -- --host 127.0.0.1 --port 3108 --strictPort`, then `node scripts/test-account-workspace.cjs`. All account/mail/provider transport is intercepted with explicit fixture identities; the browser genuinely exercises the editor, IndexedDB and download bytes. Save As is a test picker, not an operating-system proof. Evidence defaults to a fresh temporary directory. The script refuses non-loopback editors.

Follow-up review addressed the hidden/show/hidden race with an independent foreground generation fence. A hidden/superseded verification cannot install a private snapshot; the next visible event performs fresh verification. Failed verification retains the locked same-session RAM snapshot and offers an explicit, localized retry, including when recovery writes fail. The controlled native regression reproduces that sequence and passes. Five focused ownership/restoration/file modules now have 19 passing assertions, including foreground race/retention and new-workspace identity checks. Four-language mobile account/save dialogs passed at 320×568.

Factory examples keep their deterministic source fixture IDs, while genuinely new native workspace/workbook instances receive independent project UUIDs. Imported or reopened native IDs stay intact unless an explicit external import collides with an existing owned browser record, in which case the new workspace is disassociated and receives its own identity. Native sheets, wires, continuations and model data are preserved. Late file/PNG/print callbacks are fenced; account changes remove only this editor's transient print frames.
