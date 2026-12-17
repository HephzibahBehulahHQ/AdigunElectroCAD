# AdigunElectroCAD

Electrical CAD and industrial circuit simulation by HB Elektroniker. [Open the overview](https://adigunelectrocad.hephzibahbehulah.com/) or [launch Studio](https://adigunelectrocad.hephzibahbehulah.com/#studio).

## Cinematic entrance

The cinematic entrance follows the approved clean layout with all details behind icon controls. Its real motor-starter experiment and footage belong to this repository; it has no runtime dependency on another product. The deployed `/release.json` identifies the actual public revision. See [preview scope and verification](development/cinematic-preview.md).

## Production baseline

| Area | Current implementation |
| --- | --- |
| Views | Three user-facing views: overview, Studio and Laboratory. `#cad` is a Studio alias. |
| Components | 10,124 selectable definitions out of 10,692 resolvable definitions. The generated inventory records 611 symbol IDs, 105 model IDs and 10,021 selectable source-backed manufacturer records, including 10,005 physical terminal maps and 16 mechanical records. These counts describe inventory and model coverage. |
| Projects | 58 authored templates, nine multi-sheet workbook options and 17 downloadable engineering drawings. Workbook options extend templates and are counted separately. Projects support up to 100 sheets. |
| CAD | Editable components and drafting geometry, layers, terminal-based orthogonal wiring, custom bends, wire colors, endpoint reconnection, cross-sheet continuations and cable-core assignments, Undo/Redo, and local save/recovery. |
| Simulation | Supported wired motor control, PLC and analog signals, and selected device models. Laboratory has four experiment groups with supported circuit transfer to Studio. |
| Output | JSON import/export, schematic SVG and PNG, supported metric profiles in DXF, browser print/PDF, and BOM, wire and terminal reports. |
| Languages | English, German, Yorùbá and Nigerian Pidgin cover the overview and core navigation, Help and header controls. Detailed catalog and runtime text has partial translation coverage. |
| Accounts and assistant | Authenticated cloud project save/load through Supabase and a Cloudflare Worker. Adigun BOT provides rule-based guidance and reviewable edits. |

Start with **Projects** for an editable template, multi-sheet workbook or engineering drawing. To create a circuit, choose a component and place it on a free sheet. Click two terminals to connect them, or click the canvas between terminals to add bends. Use **Run** to simulate supported devices. In-app **Help** provides the quick workflow.

## Development

Requires Node.js 24 and npm. Use the checked-in lockfile.

```sh
npm ci
npm run dev
npm test
npm run build
node scripts/export-component-inventory.mjs
```

Cloudflare publishes verified builds from `main`. The production `/release.json` identifies the live source commit. [Verification and deployment](docs/VERIFICATION.md) documents release checks and configuration.

## Reference

- [CAD commands and engineering drawings](docs/CAD-INTERACTION.md)
- [Component inventory](docs/component-inventory.json) and [catalog verification](docs/COMPONENT-SYMBOL-AUDIT.md)
- [Architecture](docs/ARCHITECTURE.md), [Help](docs/HELP.md) and [project import](docs/PROJECT-IMPORT.md)
- [Current acceptance scope](docs/MILESTONES.md)

Simulation models have documented engineering assumptions and limits. Physical equipment selection, protection coordination and safety certification require the relevant manufacturer documentation and engineering validation.
