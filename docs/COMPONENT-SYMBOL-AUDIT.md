# Component inventory and validation

Generate [the inventory](component-inventory.json) with `node scripts/export-component-inventory.mjs`. Every record identifies the definition, visibility, symbol family, terminal IDs, model support and manufacturer information when available.

The production catalog contains 10,692 resolvable definitions. Of these, 10,124 are selectable, including 10,021 source-backed manufacturer records. Of those records, 10,005 have a physical terminal map and 16 represent mechanical parts. The resolver retains 568 hidden definitions for compatibility. The snapshot identifies 611 distinct symbol IDs and 105 simulation model IDs across the resolver.

The schematic anchor tests check that catalog pins resolve to their drawn endpoints. Routing and template tests exercise supported wired behavior. For hands-on verification, use the Siemens starter, Omron encoder, HBK load cell, Festo valve and other drawings under **Projects → Engineering drawings**. Model IDs describe shared executable behaviors. A source record or terminal map alone establishes neither independent simulation validation nor manufacturer certification.
