import { describe, expect, it } from "vitest";
import { catalogById } from "../src/catalog/dolCatalog";
import { encodeCustomComponent, encodeProject, parseCustomComponentJson, parseProjectJson } from "../src/projects/projectSerialization";
import { addFreeSchematicSheet, createStarterProject } from "../src/projects/starterProject";
import { terminalAnchors, terminalGridReference } from "../src/cad/terminalAnchors";
import { automaticWireBends, wireRouteObstacles } from "../src/cad/automaticWireRoute";

it("round-trips explicitly marked panel cutouts with their geometry", () => {
  const project = addFreeSchematicSheet(createStarterProject());
  const { document } = project.sheets[1];
  document.drawingGrid = { units: "mm", displaySpacing: 10, snapSpacing: 1, snapEnabled: true };
  const cutout = { id: "opening", name: "Panel opening", kind: "rectangle" as const, x1: 10, y1: 10, x2: 40, y2: 30, color: "#19324f", strokeWidth: 1, panelCutout: true };
  document.graphics = [cutout];
  expect(parseProjectJson(JSON.stringify(encodeProject(project))).sheets[1].document.graphics).toEqual([cutout]);
  cutout.x2 = cutout.x1;
  expect(parseProjectJson(JSON.stringify(encodeProject(project))).sheets[1].document.graphics).toEqual([cutout]);
  cutout.panelCutout = false;
  expect(() => parseProjectJson(JSON.stringify(encodeProject(project)))).toThrow("Graphic must span at least 0.1 units");
});

it("preserves the vertices of an explicitly marked collapsed metric polygon for repair", () => {
  const project = addFreeSchematicSheet(createStarterProject());
  const { document } = project.sheets[1];
  document.drawingGrid = { units: "mm", displaySpacing: 10, snapSpacing: 1, snapEnabled: true };
  const points = [{ x: 10, y: 10 }, { x: 20, y: 20 }, { x: 30, y: 30 }];
  const cutout = { id: "slot", name: "Slot", kind: "polygon" as const, points, x1: 10, y1: 10, x2: 30, y2: 30, color: "#19324f", strokeWidth: 1, panelCutout: true };
  document.graphics = [cutout];
  expect(parseProjectJson(JSON.stringify(encodeProject(project))).sheets[1].document.graphics).toEqual([cutout]);
  cutout.panelCutout = false;
  expect(() => parseProjectJson(JSON.stringify(encodeProject(project)))).toThrow("polygons must enclose an area");
});

function freeSheetWithComponent() {
  const project = addFreeSchematicSheet(createStarterProject());
  const seed = createStarterProject().sheets[0].document.components[0];
  project.sheets[1].document.components.push({ ...seed, id: "test-component", x: 300, y: 300, properties: { ...seed.properties } });
  return project;
}

describe("project JSON import validation", () => {
  it("round-trips isolated custom symbols and rejects missing geometry", () => {
    const component = freeSheetWithComponent().sheets[1].document.components[0];
    component.definitionId = "user.drawn-symbol";
    component.displayName = "Customer symbol";
    component.rotation = 90;
    component.layerId = "source-layer";
    component.customSymbolGraphics = [{ kind: "rectangle", x1: -24, y1: -16, x2: 24, y2: 16, color: "#19324f", fillColor: "#cfe2f3", strokeWidth: 3 }];
    const file = encodeCustomComponent(component);
    expect(file.component).not.toHaveProperty("layerId");
    expect(file.component).not.toHaveProperty("x");
    const restored = parseCustomComponentJson(JSON.stringify(file));
    expect(encodeCustomComponent(restored)).toEqual(file);
    expect(() => parseCustomComponentJson(JSON.stringify({ ...file, component: { ...file.component, customSymbolGraphics: undefined } }))).toThrow("no drawing geometry");
  });
  it("loads legacy and version 1 projects through the same validation and rejects unknown versions", () => {
    const legacy = createStarterProject();
    const encoded = encodeProject(legacy);
    expect(encoded.schemaVersion).toBe(1);
    expect(parseProjectJson(JSON.stringify(encoded))).toEqual(parseProjectJson(JSON.stringify(legacy)));
    for (const schemaVersion of [0, 2, "1", null]) {
      expect(() => parseProjectJson(JSON.stringify({ ...encoded, schemaVersion }))).toThrow("Unsupported project schema version");
    }
  });
  it("rejects duplicate sheet ids that would make edits target multiple sheets", () => {
    const input = addFreeSchematicSheet(createStarterProject());
    input.sheets[1].id = input.sheets[0].id;
    expect(() => parseProjectJson(JSON.stringify(input))).toThrow("unique sheet id");
  });
  it("rejects duplicate ids after whitespace normalization", () => {
    const input = addFreeSchematicSheet(createStarterProject());
    input.sheets[1].id = ` ${input.sheets[0].id} `;
    expect(() => parseProjectJson(JSON.stringify(input))).toThrow("unique sheet id");
  });
  it.each(["free-schematic", "reference-dol"] as const)("rejects an incompatible %s rendering model", (kind) => {
    const input = addFreeSchematicSheet(createStarterProject());
    const sheet = kind === "free-schematic" ? input.sheets[0] : input.sheets[1];
    sheet.kind = kind;
    if (kind === "free-schematic") sheet.document.id = "reference-dol-motor-starter";
    expect(() => parseProjectJson(JSON.stringify(input))).toThrow("type does not match");
  });
  it("restores an editable Siemens example saved with the old reference document ID", () => {
    const input = createStarterProject();
    input.sheets[0].kind = "free-schematic";
    expect(parseProjectJson(JSON.stringify(input)).sheets[0].kind).toBe("free-schematic");
  });
  it("round-trips per-sheet millimetre settings and rejects unsupported units", () => {
    const input = addFreeSchematicSheet(createStarterProject());
    input.sheets[1].document.drawingGrid = { units: "mm", displaySpacing: 10, snapSpacing: 1, snapEnabled: true };
    const encoded = encodeProject(input);
    expect(parseProjectJson(JSON.stringify(encoded))).toEqual(input);
    const invalid = JSON.stringify(encoded).replace('"units":"mm"', '"units":"inch"');
    expect(() => parseProjectJson(invalid)).toThrow("Invalid drawing grid");
  });
  it("round-trips a project containing both reference and free sheets", () => {
    const input = addFreeSchematicSheet(createStarterProject());
    expect(parseProjectJson(JSON.stringify(input))).toEqual(input);
  });
  it("round-trips ordered, terminal-backed continuations while retaining the original source page", () => {
    const input = addFreeSchematicSheet(addFreeSchematicSheet(createStarterProject()));
    const source = input.sheets[0].document.components.find((component) => component.id === "supply")!;
    const breaker = input.sheets[0].document.components.find((component) => component.id === "breaker")!;
    const continuationBreaker = { ...breaker, id: "breaker-page-2", reference: "Q2", x: 320, y: 260, properties: { ...breaker.properties } };
    const destinationBreaker = { ...breaker, id: "breaker-page-3", reference: "Q3", x: 320, y: 260, properties: { ...breaker.properties } };
    input.sheets[1].document.components.push(continuationBreaker);
    input.sheets[2].document.components.push(destinationBreaker);
    input.continuations = [{
      id: "power-l1-main",
      label: "L1",
      conductorColor: "#dc2626",
      points: [
        { sheetId: input.sheets[0].id, gridReference: terminalGridReference(input.sheets[0].document, { componentId: source.id, terminalId: "l1-out" }), role: "source", endpoint: { componentId: source.id, terminalId: "l1-out" } },
        { sheetId: input.sheets[1].id, gridReference: terminalGridReference(input.sheets[1].document, { componentId: continuationBreaker.id, terminalId: "l1-in" }), role: "continuation", endpoint: { componentId: continuationBreaker.id, terminalId: "l1-in" } },
        { sheetId: input.sheets[2].id, gridReference: terminalGridReference(input.sheets[2].document, { componentId: destinationBreaker.id, terminalId: "l1-in" }), role: "destination", endpoint: { componentId: destinationBreaker.id, terminalId: "l1-in" } },
      ],
    }];
    expect(parseProjectJson(JSON.stringify(input)).continuations).toEqual(input.continuations);
    const malformed = JSON.parse(JSON.stringify(input));
    malformed.continuations[0].points[2].role = "continuation";
    expect(() => parseProjectJson(JSON.stringify(malformed))).toThrow("mark point 3 as destination");
  });

  it("repairs legacy continuation grid references from their actual terminal anchors", () => {
    const input = addFreeSchematicSheet(addFreeSchematicSheet(createStarterProject()));
    const source = input.sheets[0].document.components.find((component) => component.id === "supply")!;
    const sourceBreaker = input.sheets[0].document.components.find((component) => component.id === "breaker")!;
    const breaker = { ...sourceBreaker, id: "legacy-breaker", reference: "Q2", properties: { ...sourceBreaker.properties } };
    input.sheets[1].document.components.push(breaker);
    const continuation = {
      id: "legacy-l1",
      label: "L1",
      conductorColor: "#c42626",
      points: [
        { sheetId: input.sheets[0].id, gridReference: "1.1", role: "source" as const, endpoint: { componentId: source.id, terminalId: "l1-out" } },
        { sheetId: input.sheets[1].id, gridReference: "2.1", role: "destination" as const, endpoint: { componentId: breaker.id, terminalId: "l1-in" } },
      ],
    };
    input.continuations = [continuation];
    const loaded = parseProjectJson(JSON.stringify(input));
    expect(loaded.continuations?.[0].points.map((point) => point.gridReference)).toEqual([
      terminalGridReference(input.sheets[0].document, continuation.points[0].endpoint),
      terminalGridReference(input.sheets[1].document, continuation.points[1].endpoint),
    ]);
  });

  it("round-trips a valid starter project", () => {
    const original = createStarterProject();
    const imported = parseProjectJson(JSON.stringify(original));

    expect(imported.name).toBe(original.name);
    expect(imported.sheets[0].document.wires).toHaveLength(22);
  });

  it("reopens an automatic grid wire with the same terminals and reroutes after moving a device", () => {
    const input = addFreeSchematicSheet(createStarterProject());
    const document = input.sheets[1].document;
    document.components = [
      { id: "left", definitionId: "motor.three-phase", reference: "M1", x: 360, y: 320, rotation: 0, properties: {} },
      { id: "right", definitionId: "motor.three-phase", reference: "M2", x: 660, y: 480, rotation: 0, properties: {} },
    ];
    const movedTerminal = { componentId: "right", terminalId: "u1" };
    const wire = { id: "grid-route", from: { componentId: "left", terminalId: "u1" }, to: movedTerminal, points: [], autoRouteGrid: 20 };
    document.wires = [wire];

    const reopened = parseProjectJson(JSON.stringify(encodeProject(input))).sheets[1].document;
    const [savedWire] = reopened.wires;
    expect(savedWire).toMatchObject(wire);
    const route = () => {
      const anchors = terminalAnchors(reopened);
      const anchor = (endpoint: typeof movedTerminal) => anchors.find(({ endpoint: candidate }) => candidate.componentId === endpoint.componentId && candidate.terminalId === endpoint.terminalId)!;
      return automaticWireBends(anchor(savedWire.from), anchor(savedWire.to), wireRouteObstacles(reopened.components), savedWire.autoRouteGrid);
    };
    const original = route();
    expect(original).toHaveLength(2);
    reopened.components[1].y += 80;
    const moved = route();
    expect(moved).toHaveLength(2);
    expect(original.map(({ y }) => y)).toEqual([340, 340]);
    expect(moved.map(({ y }) => y)).toEqual([400, 400]);
    expect(savedWire.to).toEqual(movedTerminal);
  });

  it("round-trips parent-linked branch metadata and rejects incomplete branch data", () => {
    const input = createStarterProject();
    const document = input.sheets[0].document;
    document.components.push({ id: "motor-2", definitionId: "motor.three-phase", reference: "M2", x: 900, y: 180, rotation: 0, properties: {} });
    const parent = document.wires[0];
    document.wires.push({ id: "branch-wire", from: parent.from, to: { componentId: "motor-2", terminalId: "u1" }, points: [], branchOfWireId: parent.id, branchSource: "from", branchPosition: .45 });
    expect(parseProjectJson(JSON.stringify(input)).sheets[0].document.wires.at(-1)).toMatchObject({ branchOfWireId: parent.id, branchSource: "from", branchPosition: .45 });
    const malformed = JSON.parse(JSON.stringify(input));
    delete malformed.sheets[0].document.wires.at(-1).branchPosition;
    expect(() => parseProjectJson(JSON.stringify(malformed))).toThrow("branch reference is incomplete");
  });

  it("persists optional component drafting colors and accepts older projects without them", () => {
    const input = freeSheetWithComponent();
    input.sheets[1].document.components[0].draftingColor = "#7b3fa1";
    expect(parseProjectJson(JSON.stringify(input)).sheets[1].document.components[0].draftingColor).toBe("#7b3fa1");
    delete input.sheets[1].document.components[0].draftingColor;
    expect(() => parseProjectJson(JSON.stringify(input))).not.toThrow();
  });

  it("persists optional user-selected component names and accepts older projects without them", () => {
    const input = freeSheetWithComponent();
    input.sheets[1].document.components[0].displayName = "Pump room supply";
    expect(parseProjectJson(JSON.stringify(input)).sheets[1].document.components[0].displayName).toBe("Pump room supply");
    delete input.sheets[1].document.components[0].displayName;
    expect(() => parseProjectJson(JSON.stringify(input))).not.toThrow();
    input.sheets[1].document.components[0].displayName = "x".repeat(81);
    expect(() => parseProjectJson(JSON.stringify(input))).toThrow("component display name");
  });

  it("round-trips authored user-symbol drawing geometry and rejects out-of-bounds primitives", () => {
    const input = freeSheetWithComponent();
    const component = input.sheets[1].document.components[0];
    component.definitionId = "user.drawn-symbol";
    component.customSymbolGraphics = [{ kind: "rectangle", x1: -24, y1: -16, x2: 24, y2: 16, color: "#19324f", fillColor: "#cfe2f3", strokeWidth: 3 }];
    expect(parseProjectJson(JSON.stringify(input)).sheets[1].document.components[0].customSymbolGraphics).toEqual(component.customSymbolGraphics);
    component.customSymbolGraphics[0].x2 = 56;
    expect(() => parseProjectJson(JSON.stringify(input))).toThrow("symbol drawing bounds");
  });

  it("persists user-positioned added terminals and rejects offsets outside the symbol workspace", () => {
    const input = freeSheetWithComponent();
    const component = input.sheets[1].document.components[0];
    component.definitionId = "user.indicator-lamp";
    component.customTerminals = [
      { id: "t1", label: "T1", kind: "control", direction: "bidirectional" },
      { id: "t2", label: "T2", kind: "control", direction: "bidirectional" },
      { id: "t3", label: "FRAME", kind: "protective-earth", direction: "input" },
    ];
    component.customTerminalOffsets = { t3: { x: 60, y: -52 } };
    expect(parseProjectJson(JSON.stringify(input)).sheets[1].document.components[0].customTerminalOffsets).toEqual(component.customTerminalOffsets);
    component.customTerminalOffsets.t3.x = 61;
    expect(() => parseProjectJson(JSON.stringify(input))).toThrow("between -60 and 60 units");
  });

  it("persists editable terminal labels and rejects labels for unknown terminals", () => {
    const input = freeSheetWithComponent();
    const component = input.sheets[1].document.components[0];
    const terminalId = catalogById.get(component.definitionId)!.terminals[0].id;
    component.terminalLabels = { [terminalId]: "LINE+" };
    expect(parseProjectJson(JSON.stringify(input)).sheets[1].document.components[0].terminalLabels).toEqual(component.terminalLabels);
    component.terminalLabels = { "not-a-terminal": "LINE+" };
    expect(() => parseProjectJson(JSON.stringify(input))).toThrow("not a catalog terminal");
  });

  it("rejects blank or overlong terminal display labels", () => {
    const input = freeSheetWithComponent();
    const component = input.sheets[1].document.components[0];
    const terminalId = catalogById.get(component.definitionId)!.terminals[0].id;
    for (const label of ["", "x".repeat(9)]) {
      component.terminalLabels = { [terminalId]: label };
      expect(() => parseProjectJson(JSON.stringify(input))).toThrow("non-empty and at most 8 characters");
    }
  });

  it("persists user-defined component data without requiring it in older projects", () => {
    const input = freeSheetWithComponent();
    input.sheets[1].document.components[0].customProperties = { Indicator: "Green", "Nominal voltage": "User selected" };
    expect(parseProjectJson(JSON.stringify(input)).sheets[1].document.components[0].customProperties).toEqual(input.sheets[1].document.components[0].customProperties);
    delete input.sheets[1].document.components[0].customProperties;
    expect(() => parseProjectJson(JSON.stringify(input))).not.toThrow();
  });

  it.each([
    { " ": "value" },
    { ["__proto__"]: "value" },
    { "A": "one", "a": "two" },
    { "Long value": "x".repeat(241) },
  ])("rejects invalid user-defined component data", (customProperties) => {
    const input = freeSheetWithComponent();
    input.sheets[1].document.components[0].customProperties = customProperties;
    expect(() => parseProjectJson(JSON.stringify(input))).toThrow(/custom component field/i);
  });

  it("rejects malformed component drafting colors", () => {
    const input = freeSheetWithComponent();
    input.sheets[1].document.components[0].draftingColor = "blue";
    expect(() => parseProjectJson(JSON.stringify(input))).toThrow("Component drafting color");
  });

  it("persists optional wire drafting colors and accepts older projects without them", () => {
    const input = createStarterProject();
    input.sheets[0].document.wires[0].draftingColor = "#7b3fa1";
    expect(parseProjectJson(JSON.stringify(input)).sheets[0].document.wires[0].draftingColor).toBe("#7b3fa1");
    delete input.sheets[0].document.wires[0].draftingColor;
    expect(() => parseProjectJson(JSON.stringify(input))).not.toThrow();
  });

  it("rejects malformed wire drafting colors", () => {
    const input = createStarterProject();
    input.sheets[0].document.wires[0].draftingColor = "violet";
    expect(() => parseProjectJson(JSON.stringify(input))).toThrow("Wire drafting color");
  });

  it("persists editable text annotations and accepts older projects without annotations", () => {
    const input = addFreeSchematicSheet(createStarterProject());
    const sheet = input.sheets[1].document;
    sheet.annotations = [{ id: "note-1", text: "Panel feed · 400 V\nTerminal A1 · branch K1", x: 180, y: 220, color: "#1565c0", fontSize: 28, rotation: 45, textAnchor: "middle", fontWeight: 700, lineSpacing: 1.5, fontStyle: "italic", backgroundColor: "#fff2cc" }];
    const imported = parseProjectJson(JSON.stringify(input));
    expect(imported.sheets[1].document.annotations).toEqual(sheet.annotations);
    delete sheet.annotations[0].textAnchor;
    expect(parseProjectJson(JSON.stringify(input)).sheets[1].document.annotations).toEqual(sheet.annotations);
    delete sheet.annotations[0].fontWeight;
    expect(parseProjectJson(JSON.stringify(input)).sheets[1].document.annotations).toEqual(sheet.annotations);
    delete sheet.annotations[0].lineSpacing;
    expect(parseProjectJson(JSON.stringify(input)).sheets[1].document.annotations).toEqual(sheet.annotations);
    delete sheet.annotations[0].fontStyle;
    expect(parseProjectJson(JSON.stringify(input)).sheets[1].document.annotations).toEqual(sheet.annotations);
    delete sheet.annotations[0].backgroundColor;
    expect(parseProjectJson(JSON.stringify(input)).sheets[1].document.annotations).toEqual(sheet.annotations);
    delete sheet.annotations[0].rotation;
    expect(parseProjectJson(JSON.stringify(input)).sheets[1].document.annotations).toEqual(sheet.annotations);
    delete sheet.annotations[0].fontSize;
    expect(parseProjectJson(JSON.stringify(input)).sheets[1].document.annotations).toEqual(sheet.annotations);

    delete input.sheets[0].document.annotations;
    expect(() => parseProjectJson(JSON.stringify(input))).not.toThrow();
  });

  it("reopens off-frame annotations and rejects invalid colors", () => {
    const input = addFreeSchematicSheet(createStarterProject());
    input.sheets[1].document.annotations = [{ id: "note-1", text: "Note", x: 1200, y: -100, color: "#1565c0" }];
    expect(parseProjectJson(JSON.stringify(input)).sheets[1].document.annotations?.[0]).toMatchObject({ x: 1200, y: -100 });
    input.sheets[1].document.annotations![0].color = "red";
    expect(() => parseProjectJson(JSON.stringify(input))).toThrow("six-digit hex color");
    input.sheets[1].document.annotations![0].color = "#1565c0";
    input.sheets[1].document.annotations![0].fontSize = 49;
    expect(() => parseProjectJson(JSON.stringify(input))).toThrow("between 8 and 48");
    input.sheets[1].document.annotations![0].fontSize = 7;
    expect(() => parseProjectJson(JSON.stringify(input))).toThrow("between 8 and 48");
    input.sheets[1].document.annotations![0].fontSize = 18;
    input.sheets[1].document.annotations![0].rotation = 360;
    expect(() => parseProjectJson(JSON.stringify(input))).toThrow("between 0 and 359 degrees");
    input.sheets[1].document.annotations![0].rotation = -1;
    expect(() => parseProjectJson(JSON.stringify(input))).toThrow("between 0 and 359 degrees");
    input.sheets[1].document.annotations![0].rotation = 0;
    input.sheets[1].document.annotations![0].textAnchor = "bogus" as "start";
    expect(() => parseProjectJson(JSON.stringify(input))).toThrow("alignment must be left, center, or right");
    input.sheets[1].document.annotations![0].textAnchor = "start";
    input.sheets[1].document.annotations![0].fontWeight = 500 as 600;
    expect(() => parseProjectJson(JSON.stringify(input))).toThrow("weight must be 400, 600, or 700");
    input.sheets[1].document.annotations![0].fontWeight = 600;
    input.sheets[1].document.annotations![0].text = Array.from({ length: 9 }, () => "line").join("\n");
    expect(() => parseProjectJson(JSON.stringify(input))).toThrow("at most 8 lines");
    input.sheets[1].document.annotations![0].text = "first\nsecond";
    input.sheets[1].document.annotations![0].lineSpacing = 3.1;
    expect(() => parseProjectJson(JSON.stringify(input))).toThrow("line spacing must be between 1 and 3");
    input.sheets[1].document.annotations![0].lineSpacing = 1.2;
    input.sheets[1].document.annotations![0].fontStyle = "obliq" as "normal";
    expect(() => parseProjectJson(JSON.stringify(input))).toThrow("font style must be normal or italic");
    input.sheets[1].document.annotations![0].fontStyle = "normal";
    input.sheets[1].document.annotations![0].backgroundColor = "yellow";
    expect(() => parseProjectJson(JSON.stringify(input))).toThrow("background color must be a six-digit hex color");
  });

  it("persists user-drawn graphics and accepts earlier projects without graphics", () => {
    const input = addFreeSchematicSheet(createStarterProject());
    input.sheets[1].document.graphics = [
      { id: "line-1", name: "Control boundary", kind: "line", x1: 100, y1: 120, x2: 200, y2: 180, color: "#1565c0", strokeWidth: 2 },
      { id: "rect-1", name: "Panel outline", kind: "rectangle", x1: 240, y1: 160, x2: 440, y2: 320, color: "#16814b", fillColor: "#ffcc80", strokeWidth: 3 },
      { id: "ellipse-1", name: "User mark", kind: "ellipse", x1: 500, y1: 160, x2: 620, y2: 240, color: "#7b3fa1", strokeWidth: 1 },
    ];
    expect(parseProjectJson(JSON.stringify(input)).sheets[1].document.graphics).toEqual(input.sheets[1].document.graphics);
    delete input.sheets[0].document.graphics;
    expect(() => parseProjectJson(JSON.stringify(input))).not.toThrow();
  });

  it("rejects malformed user-drawn graphics", () => {
    const input = addFreeSchematicSheet(createStarterProject());
    input.sheets[1].document.graphics = [{ id: "shape-1", name: "Bad shape", kind: "star" as never, x1: 0, y1: 0, x2: 200, y2: 200, color: "#1565c0", strokeWidth: 2 }];
    expect(() => parseProjectJson(JSON.stringify(input))).toThrow("Graphic kind");
    input.sheets[1].document.graphics[0].kind = "rectangle";
    input.sheets[1].document.graphics[0].x2 = 2;
    expect(() => parseProjectJson(JSON.stringify(input))).toThrow("span at least 4 units");
  });

  it("validates optional shape fill colors and keeps lines unfilled", () => {
    const input = addFreeSchematicSheet(createStarterProject());
    input.sheets[1].document.graphics = [{ id: "shape-1", name: "Panel", kind: "rectangle", x1: 0, y1: 0, x2: 100, y2: 80, color: "#1565c0", fillColor: "notacol", strokeWidth: 2 }];
    expect(() => parseProjectJson(JSON.stringify(input))).toThrow("Graphic fill color");
    input.sheets[1].document.graphics[0].fillColor = "#ffcc80";
    expect(parseProjectJson(JSON.stringify(input)).sheets[1].document.graphics?.[0].fillColor).toBe("#ffcc80");
    input.sheets[1].document.graphics[0].kind = "line";
    expect(() => parseProjectJson(JSON.stringify(input))).toThrow("Only rectangles, ellipses and polygons");
  });

  it("persists editable polylines and filled polygons with bounded vertices", () => {
    const input = addFreeSchematicSheet(createStarterProject());
    input.sheets[1].document.graphics = [
      { id: "path-1", name: "Conduit route", kind: "polyline", x1: 100, y1: 100, x2: 220, y2: 180, points: [{ x: 100, y: 100 }, { x: 160, y: 100 }, { x: 160, y: 180 }, { x: 220, y: 180 }], color: "#1565c0", strokeWidth: 3 },
      { id: "polygon-1", name: "Panel region", kind: "polygon", x1: 320, y1: 100, x2: 460, y2: 220, points: [{ x: 320, y: 100 }, { x: 460, y: 120 }, { x: 420, y: 220 }, { x: 340, y: 200 }], color: "#19324f", fillColor: "#ffcc80", strokeWidth: 2 },
    ];
    expect(parseProjectJson(JSON.stringify(input)).sheets[1].document.graphics).toEqual(input.sheets[1].document.graphics);
  });

  it("reopens off-frame paths and rejects too few vertices or zero-area polygons", () => {
    const input = addFreeSchematicSheet(createStarterProject());
    input.sheets[1].document.graphics = [{ id: "path-1", name: "Bad path", kind: "polyline", x1: 0, y1: 0, x2: 100, y2: 100, points: [{ x: 0, y: 0 }], color: "#1565c0", strokeWidth: 2 }];
    expect(() => parseProjectJson(JSON.stringify(input))).toThrow("at least 2 distinct");
    const offFrame = [{ x: -80, y: -120 }, { x: 1200, y: 860 }];
    input.sheets[1].document.graphics[0].points = offFrame;
    expect(parseProjectJson(JSON.stringify(input)).sheets[1].document.graphics?.[0].points).toEqual(offFrame);
    input.sheets[1].document.graphics[0] = { id: "polygon-1", name: "Bad polygon", kind: "polygon", x1: 0, y1: 0, x2: 100, y2: 100, points: [{ x: 0, y: 0 }, { x: 40, y: 40 }, { x: 100, y: 100 }], color: "#1565c0", strokeWidth: 2 };
    expect(() => parseProjectJson(JSON.stringify(input))).toThrow("polygons must enclose an area");
  });

  it("rejects user-drawn graphics on the fixed reference sheet where they would not render", () => {
    const input = createStarterProject();
    input.sheets[0].document.graphics = [{ id: "line-1", name: "Draft line", kind: "line", x1: 10, y1: 10, x2: 80, y2: 80, color: "#1565c0", strokeWidth: 2 }];
    expect(() => parseProjectJson(JSON.stringify(input))).toThrow("free schematic sheets only");
  });

  it("rejects unknown device definitions", () => {
    const input = JSON.parse(JSON.stringify(createStarterProject()));
    input.sheets[0].document.components[0].definitionId = "unknown.device";

    expect(() => parseProjectJson(JSON.stringify(input))).toThrow("not in the installed catalog");
  });

  it("rejects overlong component references before they can affect drawing labels", () => {
    const input = JSON.parse(JSON.stringify(createStarterProject()));
    input.sheets[0].document.components[0].reference = "R".repeat(13);

    expect(() => parseProjectJson(JSON.stringify(input))).toThrow("component reference");
  });
});



it("reopens a 3.2 mm mounting hole and retains its precise centre", () => {
  const project = addFreeSchematicSheet(createStarterProject());
  const document = project.sheets[1].document;
  document.drawingGrid = { units: "mm", displaySpacing: 10, snapSpacing: 0.1, snapEnabled: true };
  document.graphics = [{ id: "mounting-hole", name: "Mounting hole", kind: "ellipse", x1: 18.4, y1: 28.4, x2: 21.6, y2: 31.6, color: "#19324f", strokeWidth: 1 }];
  expect(parseProjectJson(JSON.stringify(encodeProject(project)))).toEqual(project);
  delete document.drawingGrid;
  expect(() => parseProjectJson(JSON.stringify(encodeProject(project)))).toThrow("4 units");
});

it("preserves footprint links by device identity across rename, reorder and unresolved source", () => {
  const project = addFreeSchematicSheet(createStarterProject());
  const [source, panel] = project.sheets;
  const component = source.document.components[0];
  panel.document.drawingGrid = { units: "mm", displaySpacing: 10, snapSpacing: 1, snapEnabled: true };
  panel.document.graphics = [{
    id: "panel-device", name: "Contactor footprint", kind: "rectangle",
    x1: 0, y1: 0, x2: 45, y2: 85, color: "#19324f", strokeWidth: 1,
    deviceLink: { sheetId: source.id, componentId: component.id },
  }];
  component.reference = "KM-renamed";
  project.sheets.reverse();
  const reopen = () => parseProjectJson(JSON.stringify(encodeProject(project)));
  expect(reopen()).toEqual(project);
  project.sheets = [panel];
  expect(reopen()).toEqual(project);
});
