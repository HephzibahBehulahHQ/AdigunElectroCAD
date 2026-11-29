# AdigunElectroCAD project rules

Follow the user's workspace rules and the operating directive in [AGENT.md](AGENT.md). Use the existing checkout, tools and lockfile. Preserve the approved Studio layout and controls unless the user explicitly requests a change.

## Production baseline

[README.md](README.md) describes shipped functionality. [Delivery milestones](docs/MILESTONES.md) records outstanding acceptance work. Derive inventory counts with `node scripts/export-component-inventory.mjs` and verify project counts against the template and engineering drawing registries.

## Engineering requirements

- Use individually connectable terminal IDs and traceable manufacturer data where available. Explain each simulation model's assumptions.
- Preserve editable document objects, terminal topology, Undo/Redo, and JSON round trips. Retain project-wide cable-core identities and reciprocal sheet references.
- Add capabilities through existing menus and commands. Help stays in the app. Laboratory transfers require an explicit user action.
- Track only production assets, reproducible fixtures and maintained documentation. Treat browser profiles, credentials and generated output as local data.
- Run relevant tests, publish small reviewed changes and verify the exact merged revision on Cloudflare before claiming it is live.
