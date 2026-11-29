# Build and verification

## Local checks

With Node.js 24 and dependencies from the npm lockfile, run `npm test` and `npm run build`. The suite covers document operations, terminals, routing, template validation, simulation, project reports and account dispatch. The production build includes the public runtime configuration and the 17 importable engineering drawings.

## Production

The Cloudflare production workflow verifies the build, publishes the Worker and static assets, and checks the live release identity and account routing. Set the Cloudflare API token in the `cloudflare-production` GitHub environment and configure the account ID there. Worker credentials belong in Cloudflare secrets. The browser's Supabase publishable key is intentionally public. Supabase row-level policies and Worker authorization protect project data.

Check [the release record](https://adigunelectrocad.hephzibahbehulah.com/release.json) against the merged commit. From the live overview enter Studio, switch language, open a template, wire two terminals, move a connected part, then save and reload. Open Laboratory, exercise one experiment and transfer its supported circuit into Studio. Record browser, viewport, release SHA and observed results.

For account policy checks, use a dedicated test account and the repository's `scripts/verify-anonymous-rls.mjs` harness. Keep credentials and resulting browser profiles outside version control.
