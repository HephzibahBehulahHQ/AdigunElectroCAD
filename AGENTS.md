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

## Approved Studio layout

The user approved production release `de23fb24e2c454998c81323a72d5734a04c2e389` on 29 November 2026. Treat it as the visual and interaction baseline for Studio.

- Open Studio with its branded header, top menus, toolbar, component sidebar and properties sidebar visible. Start free schematic sheets at 100% zoom with the bottom console collapsed.
- Preserve the large canvas, readable symbols, bold controls, and current layout and spacing. Keep **View → Focus Canvas** optional and retain its visibly labeled, high-contrast **Studio panels** return button.
- Preserve the user's layout choice across refresh. Routine selection and wiring should leave the chosen layout in place.
- Keep sign-in controls inside their dialog. Preserve keyboard and pointer access as the interface adapts to smaller viewports.
- Change this baseline only on explicit user request. Verify both modes, their visible controls, and refresh behavior after changes touching Studio layout or startup.

## Studio canvas acceptance rules

- Lock the Studio viewport to the full screen with no page scrolling. Keep at least 90% of the canvas open in Focus Canvas. Use compact telemetry at top left, icon utilities at top right, a component dock no taller than 76 px at bottom center, and Run/Stop and Reset at bottom right. HUD backgrounds must pass pointer input through. Double-click a part to edit its designator and engineering value in a compact popover beside the cursor.
- Draw placed components at ergonomic world scale at 1×. Standard two-terminal parts span 96–120 px, and adjacent multi-pin terminals have at least 20–24 px spacing. Scale down previews in the palette.
- Support infinite middle-button or Space+left-button pan, cursor-anchored wheel zoom and F to fit. Use the 20 px major grid, a zoom-sensitive 10 px minor grid, and 20 px default snapping for origins, terminals and routing vertices. Box-select parts and wires. Support R, X/Y, Ctrl+C/V/D, Delete/Backspace and Ctrl+Z/Y.
- Provide a 14 px terminal hit radius at 1×, an 8–10 px hover ring and a crosshair. Route orthogonal wires, flip the elbow with Space and finish at a destination terminal. Joining an existing segment creates a junction and merges nets. Crossings without a junction stay isolated. Attached wires reroute orthogonally during component movement.

## Mandatory landing acceptance — owner correction, 12 December 2026

Use the actual native product for demonstrations, never a generic replacement simulator or imitation interface. Reuse real product components/engine where practical, otherwise use an honestly labelled real Studio recording/capture with a working Studio link. Fit landings to the viewport unless substantial useful content requires scrolling. Keep header, content and footer in separate non-overlapping rows; expanded footer panels must close/collapse accessibly and recalculate available content space. Test the final content and pointer targets above the footer after scrolling, resizing, zoom and animations. Document bounds alone do not prove absence of overlap. Finish each product’s brand, genuine card, films/ads, landing and native Studio verification before moving on.

For products with a landing simulator, its actual interface, all adjustment controls and company header/footer must be visible simultaneously without scrolling. Put optional substantive help/demos in explicit separate views or expandable panels; never require scrolling back to see the effect of an adjustment.

## Cinematic entrance — latest owner direction,17December2026

Use the approved AdigunSPs resting structure: full-screen locally bundled licensed video, top identity plus five optional brand navigation links and top-right entry icon, central product name plus entry arrow, bottom-centered icon dock, slim icon footer. Keep descriptions, native experiment, film, search, settings and detailed guidance on demand. This supersedes earlier instructions to display all landing experiment controls on the resting screen. Suitable licensed cinematic scenery is permitted; native learning content must still use this product’s actual renderer/engine and documented model limits. Each product owns all runtime code/media/fonts/licences in its own repository. Optional outbound navigation is allowed; required runtime imports/assets from another owned product are prohibited. Preserve Studio, account and save/privacy behaviour. Preview review precedes any unapproved production deployment.
