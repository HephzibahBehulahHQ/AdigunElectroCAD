# Account and saving rollout — 20 December 2026

Development reference: [HB account and saving standard](https://github.com/HephzibahBehulahHQ/HephzibahBehulahHQ-Brand-Rules/blob/main/global-accounts-and-trials/account-and-saving-standard.md). This product must not fetch another repository at runtime.

## Observed gaps

The existing native editor saves its project and custom-component bank under shared browser keys. Signing out or changing identities does not clear the working canvas and edit history. Existing cloud selection is account-scoped, but asynchronous operations also need an identity generation guard. These are implementation gaps, not completed privacy checks.

## Narrow database candidate

`20261220000500_adigunelectrocad_minimal_table_privileges.sql` changes table/column grants only for the existing `adigunelectrocad.projects`, `user_preferences` and `my_data` tables. Existing verified-session RLS must already exist. Authenticated owner CRUD stays available; public/anonymous direct grants and authenticated TRUNCATE/REFERENCES/TRIGGER are removed. No rows, Auth records, policies, storage buckets or other products change.

The isolated PGlite runner uses the committed verified-session predicate with controlled local claims/rows. It checks owner CRUD, mismatched and expired sessions, anonymous/cross-owner denial, actual TRUNCATE denial, column REFERENCES, and each retained service-role privilege. It performs zero provider queries/writes. This does **not** certify hosted two-account privacy.

Provider application is centrally reviewed and coordinated; do not replay baseline SQL. This candidate has not been applied by this agent.

## Acceptance still pending

Native account-switch/reset, same-browser A/B visibility, guest consent, named manual save destinations, native files, actual backend profile/avatar support, and real two-account hosted verification remain pending for this product. Preserve native components, terminal topology, simulation, Undo/Redo and JSON compatibility throughout.
