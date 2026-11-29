# Architecture

The initial delivery implements the documented vertical slice: a typed catalog, terminal-aware circuit document, multi-sheet project model, deterministic DOL control model, SVG schematic rendering, local project persistence and export.

## Boundaries

- `src/catalog`: component definitions, terminal data and model bindings. See the [generated inventory](component-inventory.json) for exact current counts and catalog distinctions.
- `src/projects`: editable circuit documents built from catalog instances.
- `src/projects/starterProject.ts`: multi-sheet project state, including the DOL reference sheet and independent free schematic sheets.
- `src/projects/templateLibrary.ts`: 500 loadable, terminal-topology-validated engineering projects. Every project carries a recorded test sequence, expected component-abstraction outputs, parameterized component state, and is verified by `src/projects/templateVerification.ts`.
- `src/projects/projectSerialization.ts`: bounded local JSON import/recovery validation for project structure, catalog identities, terminal topology and readable label lengths.
- `src/projects/schematicExport.ts`: standalone SVG preparation with embedded drawing styles; the browser canvas path can render it to PNG.
- `src/reports`: derivation of BOM, wire-list and terminal-list data from the active circuit document.
- `src/cad`: placement-grid, collision, rotation, component-parameter, wire-edit and bounded project-history operations used to keep edits recoverable and placed symbols visually separate.
- `src/electrical`: graph validation independent of SVG geometry.
- `src/simulation`: deterministic DOL motor model; PLC boolean/edge/latch/gate/math/comparator and analog instrumentation functions used by the live control laboratory; and industrial-device calculations used by the live Industrial Device Lab.
- `src/simulation/functionalModels.ts`: explicit registry binding every released component model ID to a live per-instance evaluator.
- `src/simulation/circuitModels.ts`: evaluates registered functional models from placed schematic component instances and iteratively propagates unit-compatible boolean/numeric outputs over direct terminal wires.
- `src/components`: workspace presentation and accessible interaction, including category-aware placed-symbol glyphs that preserve an upright fitted reference label.

## Supported model

The DOL motor project is an educational, simplified model. It validates terminal-referenced wiring, models breaker, START/STOP, overload and contactor holding behavior, and calculates a nominal three-phase operating point. It does not establish real-world protection coordination, cable sizing, fault current, or commissioning safety.

## Not in this increment

The project library has 58 authored templates, nine workbook options and 17 engineering drawings. PLC behavior and model limits are documented in [PLC programs](PLC-PROGRAMS.md). Adigun BOT uses local rules and explicit, atomic user-approved changes. Account operations run through a Cloudflare Worker, and Supabase project data is scoped to the adigunelectrocad schema.
