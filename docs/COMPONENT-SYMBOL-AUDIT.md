# Component symbol audit

Production Studio release `e5b46be` retained X=684.375 after dragging a wired VFD on a 3.125-unit grid. The rendered wire endpoint and terminal centre coincided after drop. [Grid controls](CAD-INTERACTION.md)

The automated inventory covers 10,692 catalog definitions in 26 categories, including 10,124 selectable definitions and legacy definitions retained for saved-project compatibility. The audit reported zero fallback symbols, zero missing or coincident anchors, and zero terminal identity or coordinate failures after a combined translation, mirror, resize, and 90° rotation. It checks the shared model geometry. Visual lead-to-anchor alignment in the editor, manufacturer provenance, and live operating states still require separate evidence.

| Electrical family | Definitions | Selectable | Symbol and anchor coverage |
| --- | ---: | ---: | ---: |
| Power supply | 36 | 4 | 36 / 36 |
| Circuit breakers | 43 | 3 | 43 / 43 |
| Contactors and starters | 3 | 3 | 3 / 3 |
| Protection devices | 9927 | 9824 | 9927 / 9927 |
| Motors | 49 | 10 | 49 / 49 |
| Switches and pushbuttons | 38 | 3 | 38 / 38 |
| Logic and control | 20 | 20 | 20 / 20 |
| Advanced sensors and instrumentation | 172 | 168 | 172 / 172 |
| Pneumatics and hydraulics | 12 | 9 | 12 / 12 |
| HVAC | 6 | 6 | 6 / 6 |
| Solar and renewable energy | 9 | 5 | 9 / 9 |
| Safety and monitoring | 6 | 6 | 6 / 6 |
| Distribution and panel hardware | 25 | 23 | 25 / 25 |
| Wiring and cables | 6 | 5 | 6 / 6 |
| Transformers | 32 | 2 | 32 / 32 |
| PLC and I/O | 37 | 2 | 37 / 37 |
| Pneumatic systems | 18 | 18 | 18 / 18 |
| Relays | 47 | 2 | 47 / 47 |
| Terminal blocks | 38 | 3 | 38 / 38 |
| Sensors | 37 | 2 | 37 / 37 |
| Timers and counters | 33 | 1 | 33 / 33 |
| Measuring and indication | 26 | 1 | 26 / 26 |
| Drives and power electronics | 33 | 1 | 33 / 33 |
| Industrial loads and actuators | 36 | 1 | 36 / 36 |
| Safety and signalling | 1 | 1 | 1 / 1 |
| User symbols | 2 | 1 | 2 / 2 |

## Representative engineering drawings

The live Projects menu opens the published native drawings. The starter workbook covers the three-pole breaker, contactor and overload relay, and the winding comparison covers the six-lead motor. The remaining representative examples include the safety transformer, Finder relay, SM 1223, encoder, multilevel terminal, M12 connector, and the enclosure, plate, rail and trunking sheets. See [the engineering drawing index](CAD-INTERACTION.md#open-engineering-drawings-in-the-editor) for access and model limits.

### Breaker, overload relay, and six-lead motor

| Drawing | What the paired 85% captures show | Evidence |
| --- | --- | --- |
| Schneider Acti9 A9F74416 (four-pole) | The earlier bar across the four conductors is replaced by individual protective marks and a dashed mechanical link on the canvas and in the catalog preview. | [Before](evidence/engineering/engineering-breaker-before.png) · [After](evidence/engineering/engineering-breaker-after.png) |
| Thermal overload F1 | The revised symbol distinguishes the heater paths and the auxiliary contact paths while retaining the connected pins. | [Before](evidence/engineering/engineering-overload-before.png) · [After](evidence/engineering/engineering-overload-after.png) |
| Six-lead motor M1 | The generic motor outline is replaced by three separate windings between U1/V1/W1 and U2/V2/W2, with separate PE. The later star capture shows the shared junction dot. | [Before](evidence/engineering/engineering-six-lead-motor-before.png) · [After](evidence/engineering/engineering-six-lead-motor-after.png) · [Star junction](evidence/engineering/engineering-six-lead-star-junction.png) |
| Siemens SIMOTICS three-phase motor M1 | Three phase leads and the separate PE lead reach their existing terminal coordinates. The production check compared the first point of each SVG lead with its terminal marker. | [Before](evidence/engineering/engineering-dol-induction-motor-before.png) · [After](evidence/engineering/engineering-dol-induction-motor-after.png) |

Exercise the three-pole breaker and overload in the [Siemens starter workbook](../public/examples/siemens-dol-starter-panel.json). Open the [six-lead comparison](../public/examples/siemens-six-lead-winding-connections.json) for the star and delta drawings.

The rendered pole audit matched upper and lower wire anchors across 9,789 selectable breaker definitions, including 1,696 with switched neutral. In production Studio, four Schneider, Siemens, ABB and Eaton samples matched all 18 contact endpoints. A wire to the Siemens neutral stayed on the same terminal through a mirror, and Undo restored its original position. [Studio comparison](evidence/engineering/engineering-breaker-neutral-wire.png)

The switch-disconnector audit covers all 36 selectable definitions. In production Studio, ABB's one- through four-pole samples matched all 20 contact endpoints to the wire anchors. On the four-pole symbol, clearing **Closed** opened the artwork, and Undo restored its closed state. [Studio comparison](evidence/engineering/engineering-disconnector-pole-audit.png)

In the live L2 open-fuse fixture, the middle element has a gap and both neighboring elements remain continuous. The schematic regression checks those three paths independently. [Studio fuse fault](evidence/engineering/engineering-fuse-gap-after.png)

### Selector switch and feed-through terminals

Using the same open and closed selector fixture before and after the fix, production Studio showed the open blade clear of the opposite contact and the closed blade spanning both contacts. The catalog audit also checked the two drawn leads against their wire anchors for all 36 feed-through terminal definitions. [Before](evidence/engineering/engineering-selector-contact-before.png) · [After](evidence/engineering/engineering-selector-contact-after.png)

### On-delay timer coil and contacts

The catalog audit compares the five drawn leads with the wire anchors in all 33 on-delay timer definitions. The production fixture shows idle, timing and timed states side by side. Each renders A1, A2, 15, 16 and 18, with the contact on 16 until the configured delay is reached and on 18 afterward. [Studio comparison](evidence/engineering/engineering-timer-contact-states.png)

### Transformer voltage designations

The before image shows separate primary and secondary winding paths with P1/P2 and S1/S2. The after image adds the 230 V and 24 V designations directly above the winding groups. Both captures use the same generic pilot circuit at 85% zoom. The separate SENTRON example uses the manufacturer-specific terminal designations and verifies its nominal 8 V pilot circuit.

[Before](evidence/engineering/engineering-transformer-before.png) · [After](evidence/engineering/engineering-transformer-after.png) · [SENTRON editable drawing](../public/examples/sentron-4ac3716-pilot-panel.json)

The automated audit matches both ends of each winding to the four terminal anchors in all 32 transformer definitions. In production Studio, the SENTRON drawing matched all four rendered endpoints, retained the 36 × 90 mm front and 64 × 90 mm side, and switched the 8 V AC pilot on and off. [Live SENTRON capture](evidence/engineering/engineering-sentron-winding-alignment.png)

### SITOP 24 V power supply

The updated supply symbol draws leads to L, N, PE, +24 V and both 0 V anchors. The paired production captures show the same pilot circuit, with the revised symbol connecting each visible pin to the supply body. The production check compared all six SVG lead coordinates with their terminal markers and verified the pilot through the second return. [Before](evidence/engineering/engineering-sitop-leads-before.png) · [After](evidence/engineering/engineering-sitop-leads-after.png) · [Editable pilot project](../public/examples/sitop-psu100c-pilot-panel.json)

### Three-pole contactor and panel hardware

The three-pole contactor draws linked poles at the existing power anchors and preserves the coil and auxiliary anchors and electrical IDs. The paired 85% captures show revised spacing around the pole designations in the wired auxiliary status circuit. Library thumbnails and details reuse the schematic artwork, and detailed previews include terminal designations. [Before](evidence/engineering/engineering-siemens-contactor-before.png) · [After](evidence/engineering/engineering-siemens-contactor-after.png)

The Rittal workbook captures show default outlines on the enclosure, mounting plate, DIN rail and cable trunking. Before the fix, the enclosure and rail showed only their selection boundary and the unselected plate and trunking showed only captions. In the deployed Studio, all four bodies had visible strokes and retained their stated millimetre dimensions. The cabinet sheet had no wire terminals. Editing the DIN rail cut length from 220 to 250 mm changed its drawn width, and Undo restored 220 mm. [Editable workbook](../public/examples/rittal-ax-panel-hardware.json)

| Sheet | Before | After |
| --- | --- | --- |
| Cabinet and mounting plate | [115% capture](evidence/engineering/engineering-rittal-cabinet-and-plate.png) | [115% capture](evidence/engineering/engineering-rittal-cabinet-and-plate-visible.png) |
| Rail and trunking | [200% capture](evidence/engineering/engineering-rittal-rail-and-trunking.png) | [197% capture](evidence/engineering/engineering-rittal-rail-and-trunking-visible.png) |

The synthetic performance check indexes 100,000 generated records in test code. One local run indexed them in 44 ms, found an exact order token in 10 ms, and rendered one 40-record category page in 14 ms. These are local server-render timings. Synthetic records contribute zero production parts. Manufacturer identities and ratings require a separate source audit, and this increment adds no manufacturer-verified part records.

### Wired terminal transforms

In the live editor, M12 connector X1 pin 5 remained wired to indicator H1 terminal T1 while H1 was mirrored, resized to 150%, and rotated 90°. Undo and Redo restored the checked wire endpoint coordinates. Exporting and reopening the native JSON preserved both terminal IDs and the final wire geometry. The browser also verified that T1 and T2 each render once and remain upright. The drawing is a continuity and drafting fixture. [Editor capture](evidence/engineering/engineering-mirrored-symbol.png) · [Editable JSON](evidence/engineering/engineering-mirrored-symbol.json)

In a separate production replacement check, the editor required an explicit mapping before replacing the wired M12 connector with a PTTB terminal block. Mapping pin 5 to the upper-right terminal preserved the wire on the same component instance. Undo restored the five-pin connector, Redo restored the block, and JSON export and reopen preserved the mapped endpoint. [Editor capture](evidence/engineering/engineering-component-replacement.png) · [Editable JSON](evidence/engineering/engineering-component-replacement.json)

Remaining acceptance includes visual lead-to-anchor verification family by family, manufacturer provenance by order number, and operating state and export checks where the representative drawings lack browser evidence.

### Finder changeover relay and Siemens PLC input

Both published drawings were opened in production Studio and their linked mechanical views were checked. The Finder 38.51 transferred the 24 V DC indication from H2 to H1 when S1 was pressed, then restored H2 when released. The Siemens SM 1223 example retained nine wires and lit the external pilot when S1 was pressed. Releasing S1 switched the pilot off. [Finder drawing](../public/examples/finder-3851-changeover-panel.json) · [Live Finder capture](evidence/engineering/engineering-finder-pilot-lit.png) · [SM 1223 drawing](../public/examples/siemens-sm1223-input-wiring.json) · [Live SM 1223 capture](evidence/engineering/engineering-sm1223-pilot-lit.png)

In production Studio at release `6bbbb1f`, the selectable Generic PLC I/O module had seven drawn leads. The browser compared each lead endpoint with its named wiring anchor and verified alignment for I0, I1, AI0, AI1, Q0, Q1 and COM. [Generic PLC I/O lead alignment in Studio](evidence/engineering/engineering-plc-io-lead-alignment.png)

The lead alignment audit compares all 47 changeover relay definitions with their editor wire anchors. In the deployed Finder example, the five visible coil and contact leads matched A1, A2, 11, 12 and 14. The wired pilot transfer still passed. [Finder lead alignment in Studio](evidence/engineering/engineering-finder-lead-alignment.png)

### Encoder, connector and two-level terminal

The published Omron E6B2 drawing opened with its Ø40 mm front and side views. Selecting the front view and choosing **Go to schematic device** opened B2 and its differential pinout. The encoder's index wire now routes around the meter body and retains the same two endpoint IDs. In production Studio, the rerouted drawing displayed 20 Hz at 1,200 rpm. The native drawing's sequence test checks 0, 20, and 40 Hz at 0, 1,200, and 2,400 rpm. [Editable encoder project](../public/examples/omron-e6b2-engineering-drawing.json) · [Mechanical view](evidence/engineering/engineering-published-encoder-panel.png) · [Before](evidence/engineering/engineering-published-encoder-schematic-before.png) · [After](evidence/engineering/engineering-published-encoder-schematic-after.png) · [Live 20 Hz reading](evidence/engineering/engineering-omron-index-frequency.png)

In production Studio, both M12 housing views navigated to X2 and the two-level terminal example passed its linked body dimension and live pilot checks. [Editable M12 project](../public/examples/phoenix-m12-housing-and-pinout.json) · [M12 schematic](evidence/engineering/engineering-published-m12-schematic.png) · [Editable PTTB project](../public/examples/phoenix-pttb-two-level-pilot.json) · [Live PTTB capture](evidence/engineering/engineering-pttb-pilot-lit.png)

### Omron E2E proximity detection

In production Studio, the Omron E2E-X5MB1D12-M1 showed M12 pins 1 +V, 3 0V and 4 OUT. Wiring pin 4 to Q1 made the coil follow the sensor's **Detected** property. The example uses an ideal Boolean detection model. [Editable drawing](../public/examples/omron-e2e-detection.json) · [Studio capture](evidence/engineering/engineering-omron-e2e.png)

Opening the published drawing from the Projects menu reproduced OFF → ON → OFF on Q1. The drawing test also removes the saved wire while detection is active and checks that Q1 drops out until the wire is restored. [Published example running in Studio](evidence/engineering/engineering-omron-e2e-project.png)

The mounting sheet adds nominal 48 mm side and Ø12 mm thread-envelope references linked to B1. The mounting nuts, thread form and mating connector clearance are beyond this envelope. [Omron E2E NEXT dimensions](https://assets.omron.eu/downloads/latest/datasheet/en/d120_e2e_next_series_datasheet_en.pdf)

The live editor rendered the 48 × 12 mm side and Ø12 mm face. Following the side view's link opened B1 on the detection sheet. The drawing-library test checks both dimensions and both links. [Studio mounting capture](evidence/engineering/engineering-omron-e2e-mounting.png)

### Passive Pt100 RTD

The selectable Pt100 uses two drawn leads. The existing alarm, transmitter, and dual-probe projects now use this definition for new example instances. The schematic signal carries ideal element resistance, and the second lead remains available for drafting. The production editor displayed 138.51 Ω at 100 °C. [Editor capture](evidence/engineering/engineering-pt100-two-lead.png)

The Pt100 transmitter example also exercises the resistance transmitter's three leads. Their visible start points match the existing input, output and common pins. The production example still reported 27,648 ADC counts and energized K1 at 100 °C. [Earlier artwork](evidence/engineering/engineering-rtd-transmitter-before.png) · [Updated artwork](evidence/engineering/engineering-rtd-transmitter-after.png)

### Powered flow, level and vibration sensors

The paired 147% Studio captures show the flow, level and vibration symbols with distinct device marks. Each now draws a lead from the body to its existing supply, signal and common anchors. The browser checked all nine lead coordinates and the three simulated readings at the default settings: 16.67 Hz, 12.00 mA and 2.000 m/s². [Before](evidence/engineering/engineering-powered-sensors-before.png) · [After](evidence/engineering/engineering-powered-sensors-after.png) · [Editable comparison](evidence/engineering/engineering-powered-sensors.json)

### Window current transformer

The **CT metering and high-current indication** library project uses the window CT symbol with S1 and S2. In production Studio, 50 A entered primary current produced 2.500 A secondary and K1 stayed off. At 100 A, the wired meter read 5 A and K1 energized. Setting the primary rating to zero sent a fault to K1, and restoring the rating restored its output. The model treats the secondary current as an ideal instrumentation signal. [Studio capture](evidence/engineering/engineering-window-ct.png)

### Four-wire load-cell bridge

The **Weigh station acceptance window** project opens from the Studio Projects menu and loads into an editable Free Sheet. In production Studio, the bridge showed EXC+, EXC−, SIG+ and SIG−. Changing **Force N** yielded 0.000 mV at zero load and 5.000 mV at 500 N. The wired acceptance gate was on at 500 N, off at the 550 N upper boundary, and on again after restoring 500 N. The numerical model uses configured excitation and carries the differential result through SIG+. [Studio capture](evidence/engineering/engineering-four-wire-load-cell.png)

### Four-wire bipolar stepper

The selectable symbol shows separate A and B windings with A+, A−, B+ and B− drafting terminals. In production Studio, placing the motor from the component bank exposed four distinct terminal IDs. An A+ connection to a power junction stayed attached after dragging the motor. The symbol supports wiring and drafting. [Manufacturer wiring diagram](https://cdn.automationdirect.com/static/manuals/surestepmanual/stp_mtr_ds.pdf) · [Studio capture](evidence/engineering/engineering-four-wire-stepper.png)

### SureServo2 motor and absolute encoder

The SV2L-207N symbol separates its four power-connector positions from the seven connected positions of the motor-side encoder connector. In production Studio, placing the part showed all eleven labeled terminals. A test wire to U stayed attached as the motor moved, and a separate test wire attached to encoder position 7. The screenshot is a drafting fixture for terminal selection and attachment. [Manufacturer wiring manual](https://cdn.automationdirect.com/static/manuals/sureservo2/ch3.pdf) · [Studio capture](evidence/engineering/engineering-sureservo2.png)

### Bodine brushed DC and single-phase motors

In production Studio, the Bodine 0044 showed distinct white, black and frame-earth terminals. A wire to the white lead stayed attached when the motor was moved. [Studio capture](evidence/engineering/engineering-bodine-0044.png)

The Bodine 1025 showed RD, BK, BU and PE. Its RD wire stayed attached when the motor moved. [Studio capture](evidence/engineering/engineering-bodine-1025.png)

The 0044 native example links the editable mounting-face envelope, pilot, shaft and four radial slots to M1 on the schematic sheet. Each slot uses the specified 0.181 in width, with its length and pitch circle drawn at the midpoint of the published ranges. The outline omits the shaft flat and manufacturing tolerances. [Editable drawing](../public/examples/bodine-0044-mounting-face.json) · [Manufacturer drawing INFM0041 A](https://bodinedirect.com/content/product_pdf/0044.pdf)

In production Studio, the square face measured 61.214 mm per side, the pilot diameter measured 25.3238 mm, and the shaft envelope measured 7.9248 mm in diameter. Selecting the face and choosing **Go to schematic device** opened M1 with its white, black and frame-earth terminals. [Studio mounting view](evidence/engineering/engineering-bodine-0044-mounting-face.png)

A live editor check selected the face, pilot and shaft independently. Editing the pilot diameter to 27 mm was reversible with Undo and Redo. Exporting and reopening native JSON preserved the edited diameter, millimetre units and all three device links. The reopened pilot still navigated to M1. The linked-device selector fit inside Properties and exposed the full part name on hover. [Updated Properties panel](evidence/engineering/engineering-bodine-footprint-properties-fit.png)

The slot check measured each rendered outline at 4.5974 mm wide by 6.2103 mm long, with the four centres on a Ø70.22592 mm pitch circle. Selecting a slot in production Studio and following its device link opened M1. [Before slots](evidence/engineering/engineering-bodine-footprint-properties-fit.png) · [With slots](evidence/engineering/engineering-bodine-radial-slots.png)

The linked side view showed a 117.348 mm maximum body length, Ø61.468 mm maximum body diameter and 23.876 mm nominal shaft projection from the mounting face. Following the side view's device link in production Studio opened M1. The envelope omits the brush caps and cable exit. [Studio side view](evidence/engineering/engineering-bodine-0044-side.png)

### Hydraulic pump, cylinder and relief

The editable drawing shows six hydraulic ports and a pump outlet branched to the cylinder cap end and the relief inlet. Production Studio showed 9.00 L/min at 1,000 rpm, 19,635.0 N at 100 bar with a 50 mm bore, and relief setpoint activation at 180 bar. The pump calculation assumes 90% volumetric efficiency. Each device calculates from its configured properties. [Editable drawing](../public/examples/hydraulic-pump-cylinder-relief.json) · [Studio capture](evidence/engineering/engineering-hydraulic-ports.png)

The relief branch now attaches at a visible junction on the solid parent line. In production Studio, moving a parent route point with the keyboard moved the junction, and Undo restored its original coordinates. The selected line retained its highlight. [Before](evidence/engineering/engineering-hydraulic-ports.png) · [After](evidence/engineering/engineering-hydraulic-junction.png)

### Exact metric line geometry

On a millimetre sheet, select a line and edit **Length (mm)** or **Angle (° clockwise)** under **Panel geometry**. The first endpoint stays fixed. Angles start at the rightward horizontal axis and increase clockwise. With the length field, production Studio resized a diagonal datum from 100 to 125 mm, preserved its direction and restored both lengths through Undo and Redo. [Earlier line](evidence/engineering/engineering-metric-line-before.png) · [Length edited in Studio](evidence/engineering/engineering-metric-line-after.png)

On a millimetre sheet, Properties measures the total length of an open polyline or the full perimeter of a polygon. The live editor measured a 160 mm open path and a 280 mm closed profile, then updated the perimeter to 360 mm when its width changed. [Path measurement capture](evidence/engineering/engineering-metric-paths.png)

### Panel faceplate cut plan

The original 240 × 160 mm faceplate drawing includes a 92 × 45 mm instrument opening, two Ø22 mm control openings and four Ø5.5 mm mounting bores. Each opening is individually editable with the existing shape controls and appears dashed when marked **Panel cutout**. The production cutout check verified Undo and native reopen. [Editable faceplate](../public/examples/control-panel-faceplate-cut-plan.json) · [Cutout control evidence](evidence/engineering/engineering-panel-cutout.png)

The production SVG export uses one millimetre per viewBox unit. It retains the 240 × 160 mm blank, the 92 × 45 mm instrument opening and all seven dashed cutouts. The exported sheet includes space around the faceplate for the drawing captions. [Production Studio capture](evidence/engineering/engineering-panel-faceplate.png) · [Exported SVG](evidence/engineering/engineering-panel-faceplate.svg)

The faceplate blank is marked as a **Panel boundary**. In production Studio, moving a round opening into the instrument opening triggered an overlap warning. Moving it beyond the faceplate edge triggered a boundary warning. Each warning opened the affected cutout, and Undo cleared the warning. The **Panel cutout schedule** and project CSV list seven openings with millimetre coordinates and dimensions. [Overlap warning](evidence/engineering/engineering-panel-cutout-overlap.png) · [Boundary warning](evidence/engineering/engineering-panel-boundary-warning.png) · [Exported cutout schedule](evidence/engineering/engineering-panel-cutout-schedule.csv)

### Automatic routing, bridge sensor and valve

In production Studio, removing the encoder index wire's saved bends exposed the automatic route. The earlier route crossed the meter body. The corrected route clears the face and ends at the same signal pin. A browser check sampled the rendered SVG path against the meter body bounds. [Automatic route after the fix](evidence/engineering/engineering-published-encoder-auto-route-after.png) · [Earlier route](evidence/engineering/engineering-published-encoder-schematic-before.png)

The HBK mounting view navigated to the five-wire bridge circuit. Entering a force of 490.3325 N produced 5.000 mV and energized K1 in the simulation. [Editable HBK drawing](../public/examples/hbk-z6-mounting-comparison.json) · [Live bridge capture](evidence/engineering/engineering-hbk-acceptance.png)

The Festo mounting view linked to the five-wire coil test. Energizing V2 changed the pneumatic paths from 1 ↔ 2 and 4 ↔ 5 to 1 ↔ 4 and 2 ↔ 3. Releasing the command restored the original paths. [Editable Festo drawing](../public/examples/festo-vovg-coil-test.json) · [Energized valve capture](evidence/engineering/engineering-festo-coil-energized.png)

### Safety relay contact states

The two-sheet reset example carries S2's output to K1 terminal S34 through a project continuation. In production Studio, the continuation was created using **Electrical → Add sheet continuation**, exported with both endpoint identities, and followed with Enter. Running the project and switching S2 on the remote sheet changed all four relay blades on the relay sheet. This fixture exercises the educational Boolean model. [Editable two-sheet drawing](../public/examples/pnoz-cross-sheet-reset.json) · [Live cross-sheet reset](evidence/engineering/engineering-remote-reset.png)

The PNOZ artwork shows individual blades for 13–14, 23–24, 33–34 and 41–42. In the educational reset circuit, Studio scanned the released reset switch, then closed the three normally open blades and opened the auxiliary blade on a reset edge. Interrupting the wired channel restored all four blades to their resting states. [Earlier artwork](evidence/engineering/engineering-safety-relay-before.png) · [Updated resting state](evidence/engineering/engineering-safety-relay-after.png) · [Live reset](evidence/engineering/engineering-safety-relay-reset.png) · [Editable reset circuit](evidence/engineering/engineering-safety-relay-reset.json)

The deployed analog loopback on `968c7bc` loaded in the editor. With simulation running, PLC1 displayed `AI0 0` and `Q0 ON` for `EQ AI0 0; OUT Q0`. Stop and Undo restored the blank test canvas.

On production release `e0eedd9`, the existing Insert command placed a three-phase supply and a generic variable-frequency drive selected through the catalog. Wiring connected supply L1 to drive L1. Wire Properties changed the conductor to `#1565c0` and reconnected its target to drive L2. Editing X moved the drive from 180 to 367 drawing units. After browser reload and File → Load local save, the canvas still showed the drive at X 367, Y 280, and the wire inspector showed the saved color and both terminal IDs. This was a local drafting check with one conductor. Full three-phase operation and pointer drag were outside this check.

The catalog lead audit covers all 33 drive definitions. In production Studio at release `ceeb4c4`, all seven visible leads of the generic drive matched their named wiring anchors: L1, L2, L3, U1, V1, W1 and PE. [Drive lead alignment in Studio](evidence/engineering/engineering-vfd-lead-alignment.png)

On production release `ae8edae` (bundle `index-DAUfie8n.js`), the editable three-phase VFD feeder ran at a 25 Hz command and showed 750 rpm at M1. Removing `L2_VFD` and restarting produced `INPUT SUPPLY INCOMPLETE` at U1 and `STANDBY` at M1. Undo restored the conductor and the motor returned to 750 rpm. Stop and Undo restored the blank workspace. This verifies the generic feeder's simulated frequency and phase continuity through the deployed editor.

Production browser checks continued with the wired examples:

- `cd5104a`: Sensor detection energized the solenoid through the scanned PLC. Clearing detection retained the output. The stop input retracted the solenoid, and releasing stop did not re-energize it.
- `ab07a3f`: The timed interface relay example held Y1 during the timer delay, transferred to Y2 when K1 energized, and returned to Y1 when S1 opened.
- `2149013` (`index-BNeYhr_o.js`): Closing the transformer example's primary switch lit H1 at 24 V AC. Changing the secondary setting to 12 V in Properties turned H1 off with the voltage-rating mismatch diagnostic. Restoring 24 V relit H1. Stop and Undo restored the blank workspace.
- `7326657`: Changing the transformer secondary from 24 to 12 V took one Undo to reverse. Leaving a field unchanged or submitting a blank number left the history unchanged.
- `e35a37c` (`index-DPEQi79_.js`): Exported the three-phase VFD feeder while Wiring was active. The downloaded SVG parsed as XML and contained 22 passive terminal markers, nine power wire paths, solid power-conductor styling, and no interactive anchor groups. Both SVG and PNG were 1100 × 780. Undo restored the blank workspace.

Production browser checks on release `26e070c` verified the wired pilot circuit. START closed its blade and lit the lamp; STOP opened its blade and extinguished the lamp; releasing STOP relit it with START held. Stop restored both default blades. Exact order-number search opened the Siemens contactor preview with coil and auxiliary terminal designations, and the wired Siemens DOL example changed KM1 from de-energized to energized on START. The browser check also exposed crowded vertical pole designations, addressed by fitting their labels to the pole pitch in the preview and canvas.

### Panel meter

Production Studio release `472e83d` matched the Generic Panel meter’s supply, common and signal lead endpoints to their named wiring anchors. [Panel meter lead alignment in Studio](evidence/engineering/engineering-panel-meter-lead-alignment.png)

### Solenoid actuator

In production Studio release `5ad4822`, the Generic Solenoid actuator's two coil leads met the A1 and A2 wiring anchors. The browser check compared the rendered lead ends with both named terminal markers. [Solenoid coil lead alignment in Studio](evidence/engineering/engineering-solenoid-lead-alignment.png)

### Generic proximity sensor

In production Studio release `47e8334`, the Generic Proximity sensor's +24 V, 0 V and signal leads met their respective named wiring anchors. [Proximity sensor lead alignment in Studio](evidence/engineering/engineering-generic-proximity-lead-alignment.png)

### HVAC controls

In production Studio release `103c90e`, each drawn input, output and common lead on the thermostat, humidistat and damper actuator met the corresponding wiring anchor. The browser checked nine endpoints across the three placed symbols. [HVAC control lead alignment in Studio](evidence/engineering/engineering-hvac-control-lead-alignment.png)

### Solar charge controller

New solar panel and battery bank placements have positive and negative DC terminals and a separate protective-earth anchor. The earlier definitions remain available when opening drawings saved with their original terminal IDs.

In production Studio release `978c84b`, the solar charge controller showed IN, OUT and COM leads. The browser confirmed that each of the three rendered lead endpoints met its named wiring anchor. [Charge controller lead alignment in Studio](evidence/engineering/engineering-solar-controller-lead-alignment.png)

### Solar panel and battery bank

In production Studio release `7a94757`, the browser verified that all six drawn leads across the solar panel and battery bank met their named DC positive, DC negative and protective-earth wiring anchors. [Renewable DC lead alignment in Studio](evidence/engineering/engineering-renewable-dc-lead-alignment.png)

### Single-phase inverter

In Studio release `b01c2aa`, all five drawn inverter leads met their named DC input, AC output and protective-earth wiring anchors. [Inverter lead alignment in Studio](evidence/engineering/engineering-inverter-lead-alignment.png)

### Two-pole grid tie switch

In Studio release `1a06373`, all four drawn leads met their named source and grid wiring anchors. Both contacts started closed with the default properties and opened when Grid Present was cleared. [Grid tie switch in Studio](evidence/engineering/engineering-grid-tie-lead-alignment.png)

### HVAC power equipment

In production Studio release `4347a44`, the heating element, cooling fan and chiller each showed L1, L2, L3 and protective-earth leads. All twelve drawn endpoints met their named wiring anchors. [HVAC power lead alignment in Studio](evidence/engineering/engineering-hvac-power-lead-alignment.png)

### Panel climate equipment

In production Studio release `884e276`, all eight drawn L1, L2, L3 and protective-earth leads on the panel heater and cooling fan met their named wiring anchors. [Panel heater and cooling fan in Studio](evidence/engineering/engineering-panel-climate-lead-alignment.png)

### Safety monitoring signal leads

In production Studio release `93233b1`, the light curtain, pull-cord switch, zero-speed switch and earth-leakage relay each showed IN, OUT and COM leads. All twelve rendered lead endpoints met their named wiring anchors. [Monitoring symbols in Studio](evidence/engineering/engineering-monitoring-lead-alignment.png)

### Phase-failure relay

In production Studio release `2ed88b8`, the browser checked the four rendered leads against their named wiring anchors. L1, L2, L3 and protective earth all aligned. [Phase-failure relay in Studio](evidence/engineering/engineering-phase-monitor-lead-alignment.png)

### Safety relay lead alignment

In production Studio release `adc136c`, all five drawn leads on the generic dual-channel relay and all sixteen on the Pilz PNOZ X2.7P met their named wiring anchors. [Safety relay lead alignment in Studio](evidence/engineering/engineering-safety-relay-lead-alignment.png)

### Distribution board

In production Studio release `cd19a6e`, the distribution board showed four leads. The browser verified that L1, L2, L3 and protective earth each met its named wiring anchor. [Distribution board in Studio](evidence/engineering/engineering-distribution-board-lead-alignment.png)

### Manual branch during component drag

In production Studio release `24e15e6`, a manually routed branch was attached to an existing wire. Before the drag, during pointer movement and after drop, the branch stayed orthogonal and its endpoint matched the moving terminal. The junction stayed at the same position on the parent wire and the manual bend remained in the route. [Wire after drop in Studio](evidence/engineering/engineering-live-wire-rubber-band.png)

### Three-phase and neutral busbar

Production Studio release `391ebd5` aligned all eight lead endpoints with their named wiring anchors. The VFD feeder regression verifies that each phase conducts across its own rail and that disconnecting any one phase leaves the drive without complete input power. [Busbar lead alignment in Studio](evidence/engineering/engineering-busbar-lead-alignment.png)

In production Studio release `5d49d39`, **Projects → Busbar neutral return and transformer pilot → Load into Free Sheet** opened the editable six-wire drawing. **Check active sheet** passed its built-in operating sequence. The separate wired-control regression confirms 24 V at the pilot with the neutral path complete and 0 V when either connection to the neutral rail is removed. [Busbar neutral pilot in Studio](evidence/engineering/engineering-busbar-neutral-pilot.png)

### Variable-frequency drive terminal approach

The live Studio comparison uses a single test conductor from U/T1 on one drive to L1 on the other. In release `b4da7d2`, the route left U/T1 vertically through the neighboring output markers. In release `6e68469`, the route follows both side leads horizontally and bends clear of the markers. Moving the right drive shifted the vertical trunk from X 520 to X 560 while the conductor stayed attached.

**File → Save locally**, a page reload and **File → Load local save** restored the route and the connected terminal coordinates. Moving the drive again shifted the trunk to X 600. The anchor regression checks that a 90° rotation swaps the side and PE routing axes while retaining terminal IDs.

[Before](evidence/engineering/engineering-vfd-pin-approach-before.png) · [After](evidence/engineering/engineering-vfd-pin-approach-after.png) · [Reopened and moved](evidence/engineering/engineering-vfd-pin-approach-reopened.png)

### Rotated Festo valve coil

In production Studio release `ef23926`, a test conductor left the unrotated Festo VOVG coil horizontally and reached the coil on the valve rotated 90° vertically. The browser compared both SVG path endpoints to their X1.1 terminal markers in screen coordinates. Undo removed the wire and Redo restored the same path. [Rotated valve coil in Studio](evidence/engineering/engineering-festo-rotated-coil.png)

The same temporary Studio drawing in release `3a4e5e9` shows a measured 8 CSS pixel gap between the V2 reference and the lower port labels at 100% zoom. The coil route and Undo/Redo checks still pass. [Before label spacing](evidence/engineering/engineering-festo-rotated-coil.png) · [After label spacing](evidence/engineering/engineering-festo-label-clearance-after.png)

### Collapsed panel cutout repair

In production Studio release `19d9fb3`, a local test copy of the faceplate drawing was imported with one collapsed control opening. Diagnostics flagged the opening and the schedule listed six other cutouts. **Open affected cutout** selected the shape. Restoring its width to 22 mm cleared the warning and returned the 22 × 22 mm opening to the schedule at X 480, Y 380. [Before repair](evidence/engineering/engineering-panel-zero-area-warning.png) · [After repair](evidence/engineering/engineering-panel-zero-area-repaired.png)

In production Studio release `debf5a6`, importing a marked polygon with three collinear vertices triggered the same warning and left six openings in the schedule. **Open affected cutout** selected the polygon. Dragging its middle vertex off the line cleared the warning and restored the seventh opening. Undo removed the row again and Redo restored it. [Before vertex repair](evidence/engineering/engineering-panel-polygon-repair-warning.png) · [After vertex repair](evidence/engineering/engineering-panel-polygon-repair-repaired.png)

The published faceplate drawing was opened through **Engineering drawings** in production release `66be8ff`. Control 1 was changed to Ø24 mm and saved locally. After reload and **Load local save**, the inspector still showed Ø24 mm. A second edit changed it to Ø26 mm. The two apertures were labeled separately to distinguish Control 1 from the Ø22 mm Control 2. Both exports preserve the opening coordinates and metric dimensions. [Editable Studio export](evidence/engineering/engineering-panel-reopened-cut-plan.json) · [Matching cutout schedule](evidence/engineering/engineering-panel-reopened-cutout-schedule.csv)

### Schematic scale and linked footprint dimensions

In production Studio release `d406052`, the linked contactor outline showed 45 × 85 mm in the panel inspector. **Go to schematic device** opened its symbol. After changing the symbol from 100% to 140%, the **Linked panel drawings** control returned to the same selected outline. The inspector still showed 45 × 85 mm. [Linked panel outline after schematic resize](evidence/engineering/engineering-linked-panel-symbol-scale.png)

In production Studio release `b7e3baa`, changing the linked contactor outline width from 45 to 50 mm triggered footprint review and kept the schematic link. **Mark footprint reviewed** cleared the flag. Undo restored the flag with the width still at 50 mm. The screenshot shows the original review wording, which referred to a device change. The updated inspector asks users to check the dimensions and mounting features against the linked device. [Footprint resize review in Studio](evidence/engineering/engineering-linked-panel-resize-review.png)

In production Studio release `6c1997b`, dragging a vertex inward on a linked contactor polygon changed the profile while keeping the 45 × 85 mm bounds. The schematic link remained available and the inspector required footprint review. Marking it reviewed cleared the flag, and Undo restored the flag on the edited profile. [Linked polygon after vertex edit](evidence/engineering/engineering-linked-panel-vertex-review.png)

### Mounting clearance at the panel boundary

In production Studio release `5e3744b`, the documented mounting clearance extended beyond a 110 mm tall marked boundary even though the contactor outline fit. **Open affected footprint** selected the linked contactor outline. Changing the boundary height to 120 mm cleared the warning. [Warning in Studio](evidence/engineering/engineering-panel-mounting-boundary.png) · [Editable test drawing](evidence/engineering/engineering-panel-mounting-boundary.json)

In production Studio release `5a8d8a5`, a generic drive outline extended beyond a marked panel boundary. **Open affected footprint** selected the linked outline. Moving its centre 10 mm inside the panel cleared the warning. Undo restored it. The outline dimensions are test geometry. [Before](evidence/engineering/engineering-panel-outline-boundary.png) · [After](evidence/engineering/engineering-panel-outline-boundary-repaired.png) · [Editable drawing](evidence/engineering/engineering-panel-outline-boundary.json)

In production Studio release `30dae8c`, a DIN rail rotated 90° exceeded the marked panel boundary at a cut length of 100 mm. **Open affected footprint** selected the rail. Editing its cut length to 80 mm cleared the warning, and Undo restored it. [Studio warning](evidence/engineering/engineering-panel-hardware-boundary.png) · [Editable test drawing](evidence/engineering/engineering-panel-hardware-boundary.json)

### Cable trunking interference

In production Studio release `1350e00`, CT1 first entered the documented contactor mounting clearance. Moving it closer changed the warning to a physical footprint overlap. Both warnings selected CT1. Moving it clear removed the warning, and Undo restored the overlap warning. [Mounting clearance](evidence/engineering/engineering-panel-trunking-clearance.png) · [Physical overlap](evidence/engineering/engineering-panel-trunking-overlap.png) · [Editable drawing](evidence/engineering/engineering-panel-trunking-clearance.json)

In production Studio release `441691a`, a round bore overlapped CT1. **Open affected cutout** selected the bore. Moving its centre from Y 342 to Y 340 mm left it tangent to the trunking and cleared the warning. Undo restored the overlap. [Studio warning](evidence/engineering/engineering-panel-trunking-cutout.png) · [Editable drawing](evidence/engineering/engineering-panel-trunking-cutout.json)

### Published drawing library and functional rewiring

The production library check opened all 17 native drawings through **Projects → Engineering drawings** and rendered their 40 sheets. Each drawing accepted a reference or profile name edit and Undo. On each of the 17 wired sheets, a net rename preserved both terminal IDs and Undo restored the original name. A separate check recreated one connection per wired sheet through the Wiring tool. In production release a341dd5, an edited device reference or profile name also survived Export JSON and Import JSON for each of the 17 drawings. The automated library check verifies that the native round trip preserves the complete parsed document and that each physical outline link still resolves.

Removing and recreating a connection restored the simulated 8 V AC SENTRON pilot and the 24 V DC Finder normally open pilot. In release `7b04334`, opening the SM 1223 field wire cleared I0. Reconnecting the switch to X10 pin 4 restored I0 with the switch pressed. [SENTRON pilot](evidence/engineering/engineering-sentron-pilot-rewired.png) · [Finder pilot](evidence/engineering/engineering-finder-pilot-rewired.png) · [SM 1223 input](evidence/engineering/engineering-sm1223-input-rewired.png)

In production Studio release `d570282`, the I0 lead turned green when driven, cleared when the field wire was removed, and turned green again after the original terminals were reconnected. A separate editable test drawing adds I4 on X11 and its own group common. With the switch pressed, I0 and I4 were active. Opening the X11 common left I0 active and cleared I4. Reconnecting the common restored I4. [Active I0](evidence/engineering/engineering-sm1223-input-canvas.png) · [Both groups in Studio](evidence/engineering/engineering-sm1223-input-groups.png) · [Editable two-group test](evidence/engineering/engineering-sm1223-input-groups.json)

### Terminal level isolation and connector pin movement

In production Studio release `f123c27`, the Phoenix Contact PTTB pilot stayed off when wired to the lower level. Reconnecting the original upper-level terminal restored 24 V DC. In the published M12 drawing, both housing views opened the linked X2 symbol. Moving X2 by 40 drawing units changed the wire path while its endpoint remained on pin 5. Undo restored the original path. [PTTB pilot after rewiring](evidence/engineering/engineering-pttb-level-rewired.png) · [M12 pin after movement](evidence/engineering/engineering-m12-pin-follow.png)

In production Studio release `36d854a`, dragging the middle vertex of a folded route changed the measured polyline length from 160 mm to 100 mm. The canvas label and the **Path length (mm)** field showed the same value. Undo restored the 160 mm path. [Edited metric polyline](evidence/engineering/engineering-metric-polyline-label.png)

### Automatic routing around device captions

In production release `87434b4`, the automatic grid route cleared both motor captions before and after moving M2 by 80 drawing units. In release `648fabb`, the browser confirmed that the preferred vertical approach crossed the conveyor motor caption. The selected fallback cleared both rendered captions. These are routing fixtures. [Grid route after movement](evidence/engineering/engineering-motor-caption-route.png) · [Editable movement fixture](evidence/engineering/engineering-motor-caption-route.json) · [Fallback route](evidence/engineering/engineering-motor-caption-fallback.png) · [Editable fallback fixture](evidence/engineering/engineering-motor-caption-fallback.json)

### Metric DXF interchange

**File → Export metric profiles DXF** exports the active millimetre sheet's drafting geometry. Use the native project JSON to preserve device links, wiring, and project state. DXF uses a Y-up coordinate system, with no change to scale, and places cutouts and panel boundaries on separate layers.

An independent readback with dxf-parser 1.1.2 checked all 17 published metric sheets containing drafting graphics. Across 54 entities, it verified millimetre units, layer assignment, vertices, open and closed polylines, and curve centres and radii or axis ratios. [Faceplate DXF](evidence/engineering/engineering-faceplate-profiles.dxf) · [Editable native faceplate](../public/examples/control-panel-faceplate-cut-plan.json)

Production Studio release `4ac4f9f` downloaded both hardware-only Rittal sheets through **File → Export metric profiles DXF**. Independent readback confirmed the 380 × 300 mm cabinet, 330 × 275 mm mounting plate, 220 × 35 mm DIN rail and 220 × 100 mm trunking. The cabinet sheet contains eight line segments on MOUNTING_CENTRES for four attachment crosses. Its default plate has no bores on CUTOUTS. [Studio cabinet DXF](evidence/engineering/engineering-rittal-cabinet-and-plate.dxf) · [Editable Rittal workbook](../public/examples/rittal-ax-panel-hardware.json)

### Linked cable entry plate

In production Studio release `8cdb013`, the incoming supply opening changed from Ø32 to Ø36 mm. Undo restored Ø32 mm and Redo restored Ø36 mm. Exporting and reimporting native JSON preserved the edited opening and its original enclosure link. The link returned to the selected 380 mm cabinet. The enclosure instance in the exported project matched the published example. [Before](evidence/engineering/engineering-cable-entry-before.png) · [After](evidence/engineering/engineering-cable-entry-after.png) · [Edited native project](evidence/engineering/engineering-cable-entry-reopened.json)

Production release `186cd56` showed the panel-edge coordinates in **Reports → Entire project** and exported them to CSV. The three opening centres are 70, 160 and 250 mm from the left edge and 70 mm from the top. When more than one marked panel contains an opening, its panel-relative columns are blank. [Production cutout schedule](evidence/engineering/engineering-cable-entry-datums.csv)

### Dense terminal targets at actual size

Production release `828b79d` placed a generic VFD through the floating palette at 100% zoom. Its L1 and L2 inputs measured 20 px apart. Pointer positions on either side of their midpoint selected the nearer hit region, displayed a 9 px ring and crosshair, and started a wire on L1 when clicked. The same Studio view measured a 96 px span on the 230 V control supply, hydraulic cylinder, window CT and generic solenoid. The catalog geometry audit passed 217 tests. [Production hover capture](evidence/engineering/studio-dense-pin-hover.png)
