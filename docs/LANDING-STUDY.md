# Native Studio landing

The landing shows an authentic full-viewport capture of the actual native Studio after using Projects → Load into Free Sheet and manually fitting the complete drawing into the captured view. It links directly to the real Studio. It is an image, not a simulator. The separate conceptual motor-control lesson has been removed. Native project state, engine, controls and startup remain unchanged.

The company contact footer expands and collapses with a keyboard-accessible button. It occupies a real grid row, and its ResizeObserver updates native layout offsets. The central landing panel has an explicit bounded height and reserved footer space; scroll only for the existing substantive guide content.

Acceptance must inspect the last guide content and clickable links after scrolling, footer expansion/collapse, resize, zoom and completed animations. Merely checking document dimensions is insufficient.

The native drawing capture is illustrative product media, not a second application and not a live simulation. The real Studio remains the place to edit and run projects. Optional help is collapsed by default; the landing image and all primary navigation fit without scrolling.

`npm run verify:landing` exercises the built product at six viewport sizes, footer expansion/collapse, preserved brand navigation, native image loading, zero default scrolling, native Studio entry/return, and hit testing of the final help link. The PR workflow runs it after the build with pinned Playwright. Updated shell URLs carry content fingerprints so returning browsers request the changed local CSS/JavaScript.
