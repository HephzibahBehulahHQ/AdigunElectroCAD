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

## Studio canvas acceptance rules

- Lock the Studio viewport to the full screen with no page scrolling. Keep at least 90% of the canvas open in Focus Canvas. Use compact telemetry at top left, icon utilities at top right, a component dock no taller than 76 px at bottom center, and Run/Stop and Reset at bottom right. HUD backgrounds must pass pointer input through. Double-click a part to edit its designator and engineering value in a compact popover beside the cursor.
- Draw placed components at ergonomic world scale at 1×. Standard two-terminal parts span 96–120 px, and adjacent multi-pin terminals have at least 20–24 px spacing. Scale down previews in the palette.
- Support infinite middle-button or Space+left-button pan, cursor-anchored wheel zoom and F to fit. Use the 20 px major grid, a zoom-sensitive 10 px minor grid, and 20 px default snapping for origins, terminals and routing vertices. Box-select parts and wires. Support R, X/Y, Ctrl+C/V/D, Delete/Backspace and Ctrl+Z/Y.
- Provide a 14 px terminal hit radius at 1×, an 8–10 px hover ring and a crosshair. Route orthogonal wires, flip the elbow with Space and finish at a destination terminal. Joining an existing segment creates a junction and merges nets. Crossings without a junction stay isolated. Attached wires reroute orthogonally during component movement.
