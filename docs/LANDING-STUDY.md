# Native Studio landing circuit

The landing uses the same source-backed DOL template, project-load operation, circuit clock, wired-control evaluator, functional-model outputs and Schematic renderer as the native Studio. No separate Boolean simulation model or imitation component drawing is supplied. The drawing is a read-only native view with pan, zoom and Fit; its operating buttons call native validated Boolean-input operations. Open Studio remains the place to edit full projects.

## Actual circuit behaviour

Q1 disconnects motor power, while X2 and T1 provide an independent control supply. A held KM1 therefore remains energised after opening Q1, and closing Q1 restores the nominal motor operating point. S0 releases KM1; F1 trips the overload contact, and resetting F1 does not restart the released contactor. The UI displays the native model’s own values, including the nominal 1470 rpm / 7.5 kW point. These are model outputs, not physical measurements.

The landing runtime is separate from editable Studio state. It does not write the Studio project store, create an account or start the four-minute Studio trial. It pauses its clock when the visitor enters Studio and preserves its own exercise state on return. Keyboard events within the exercise do not propagate to the hidden native editor. The Studio engine, templates, account contract, startup and saved documents are unchanged.

## Fixed layout and verification

The native drawing, operating controls, feedback and company header/footer stay in bounded rows. The contact footer expands/collapses accessibly while retaining five brand links. Narrow screens use compact controls; short landscape screens prioritise the working circuit. Optional substantial help remains in its explicit disclosure.

`npm run verify:landing` tests the built product at eight viewport sizes: real nine-component drawing, native start/stop, separate-supply behaviour, overload reset, zero trial-start requests, preserved project storage, no default scrolling, visible controls, footer collapse, final-help-link hit targets and Studio entry/return. Native-runtime integration tests cover latching, independent supplies, overload reset, immutable project state and protected runtime parameters.

The previous genuine Studio capture remains a local media asset so old cached releases do not receive a missing-file response. Current landing interaction uses the native renderer and runtime. All code/assets remain product-owned; no shared repository or runtime dependency is introduced.
