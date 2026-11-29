import { describe, expect, it } from "vitest";
import { canPlaceComponent, createManualWire, duplicateComponentInstance, findOpenPlacement, moveComponent, moveComponentsByGrid, nextComponentReference, reconnectWire, removeComponent, removeWire, renameWire, resizeComponent, rotateComponent, updateComponentProperty } from "../src/cad/documentOps";
import { createDolMotorStarter } from "../src/projects/dolMotorStarter";
import { createAnalogLevelProject } from "../src/projects/analogLevelProject";
import { createStarDeltaCircuit } from "../src/projects/starDeltaCircuit";
import { moveComponentToGrid } from "../src/cad/documentOps";
import { copyComponentSelection, moveComponentsByOffset, pasteComponentSelection, transformComponent } from "../src/cad/documentOps";
import { terminalAnchors } from "../src/cad/terminalAnchors";
import { parseProjectJson } from "../src/projects/projectSerialization";
import { createBlankProject, createStarterProject } from "../src/projects/starterProject";

it("reopens a compact supply at its new 96-unit terminal span", () => {
  const project = createBlankProject();
  const document = project.sheets[0].document;
  document.components = [{ id: "supply", definitionId: "supply.control", reference: "X1", x: 300, y: 300, rotation: 0, properties: {} }];
  const resized = resizeComponent(document, "supply", 4);
  expect(resized.ok).toBe(true);
  project.sheets[0].document = resized.document;
  const reopened = parseProjectJson(JSON.stringify(project)).sheets[0].document;
  const [line, neutral] = terminalAnchors(reopened);
  expect([line.endpoint.terminalId, neutral.endpoint.terminalId]).toEqual(["line", "neutral"]);
  expect(Math.hypot(line.x - neutral.x, line.y - neutral.y)).toBe(96);
});

it("pastes connected components with new IDs while retaining their terminal identities", () => {
  const document = createAnalogLevelProject().document;
  const wire = document.wires.find(item => !item.branchOfWireId)!;
  const clipboard = copyComponentSelection(document, [wire.from.componentId, wire.to.componentId]);
  const pasted = pasteComponentSelection({ ...document, components: [], wires: [],
    drawingGrid: { displaySpacing: 20, snapSpacing: 37, snapEnabled: true } }, clipboard, "fixture", () => "X")!;
  expect(pasted.components).toHaveLength(2);
  const copiedWire = pasted.wires[clipboard.wires.findIndex(item => item.id === wire.id)];
  expect(copiedWire.from.terminalId).toBe(wire.from.terminalId);
  expect(copiedWire.to.terminalId).toBe(wire.to.terminalId);
  expect(pasted.components.map(component => component.id)).toContain(copiedWire.from.componentId);
  expect(pasted.components.map(component => component.id)).toContain(copiedWire.to.componentId);
  expect(copiedWire.from.componentId).not.toBe(wire.from.componentId);
  const [source, other] = clipboard.components;
  const [origin, translated] = pasted.components;
  expect([origin.x % 37, origin.y % 37]).toEqual([0, 0]);
  expect([translated.x - origin.x, translated.y - origin.y]).toEqual([other.x - source.x, other.y - source.y]);
  expect(copiedWire.points).toEqual(wire.points.map(point => ({
    x: point.x + (origin.x - source.x), y: point.y + (origin.y - source.y),
  })));
});

it("saves and reopens a rotated wired device at negative drawing coordinates", () => {
  const document = createAnalogLevelProject().document;
  const moved = moveComponentsByOffset(document, ["level"], -325.5, -500);
  expect(moved.ok).toBe(true);
  const rotated = transformComponent(moved.document, "level", { kind: "rotate", rotation: 90 });
  expect(rotated.ok).toBe(true);
  const route = [{ x: -120, y: -260 }, { x: 280, y: -260 }];
  const routed = rotated.document.wires.map(wire => wire.id === "level-current" ? { ...wire, points: route, autoRouteGrid: 20 } : wire);
  const project = createBlankProject();
  project.sheets[0].document = { ...rotated.document, wires: routed };
  const reopened = parseProjectJson(JSON.stringify(project)).sheets[0].document;
  expect(reopened.components.find(component => component.id === "level")).toMatchObject({ x: -185.5, y: -200, rotation: 90 });
  expect(reopened.wires).toEqual(routed);
  expect(reopened.wires.map(({ from, to }) => ({ from, to }))).toEqual(document.wires.map(({ from, to }) => ({ from, to })));
  const isSignal = (item: ReturnType<typeof terminalAnchors>[number]) => item.endpoint.componentId === "level" && item.endpoint.terminalId === "signal";
  const originalAnchor = terminalAnchors(document).find(isSignal)!;
  expect(terminalAnchors(reopened).find(isSignal)).toMatchObject({ x: -185.5 - (originalAnchor.y - 300), y: -200 + (originalAnchor.x - 140) });
});

it("preserves off-grid coordinates and attached wires during a free move", () => {
  const document = createAnalogLevelProject().document;
  const moved = moveComponentsByOffset(document, ["level"], 17.25, 34.5);
  expect(moved.ok).toBe(true);
  expect(moved.document.components.find((item) => item.id === "level")).toMatchObject({ x: 157.25, y: 334.5 });
  expect(moved.document.wires).toBe(document.wires);
  expect(moveComponentsByOffset(document, ["level"], 200, 0)).toMatchObject({ ok: false, document });
});

it("stores clean drag coordinates and preserves the original precision on the unmoved axis", () => {
  const document = createAnalogLevelProject().document;
  const level = document.components.find((item) => item.id === "level")!;
  level.x = 140.29;
  level.y = 300.12345;
  const moved = moveComponentsByOffset(document, ["level"], 0.63, 0, 2);
  expect(moved.document.components.find((item) => item.id === "level")).toMatchObject({ x: 140.92, y: 300.12345 });
  expect(moveComponentsByOffset(moved.document, ["level"], 0.001, 0, 2).document).toBe(moved.document);
});

it("reconnects the source and carries dependent taps while retaining wire appearance", () => {
  const document = createAnalogLevelProject().document;
  const parent = document.wires.find((item) => item.id === "plc-output")!;
  parent.draftingColor = "#a12345";
  parent.lineWeight = 4;
  const branch = createManualWire(document, parent.from, { componentId: "second-load", terminalId: "in" }, { wireId: parent.id, source: "from", position: .5 });
  document.wires.push(branch);
  const replacement = { componentId: "plc", terminalId: "out-1" };
  const result = reconnectWire(document, parent.id, replacement, "from");
  expect(result.wires.find((item) => item.id === parent.id)).toMatchObject({ from: replacement, to: parent.to, draftingColor: "#a12345", lineWeight: 4 });
  expect(result.wires.find((item) => item.id === branch.id)).toMatchObject({ from: replacement, branchOfWireId: parent.id, to: branch.to });
  expect(reconnectWire(result, parent.id, replacement, "from")).toBe(result);
});

describe("component movement", () => {
  it("assigns unique references across component definitions that share a prefix", () => {
    const stop = { id: "stop", definitionId: "pushbutton.stop-nc", reference: "S1", x: 180, y: 160, rotation: 0 as const, properties: {} };
    const start = { id: "start", definitionId: "pushbutton.start-no", reference: "S2", x: 360, y: 160, rotation: 0 as const, properties: {} };
    expect(nextComponentReference([], "S")).toBe("S1");
    expect(nextComponentReference([stop, start], "S")).toBe("S3");
    expect(nextComponentReference([stop, start], "KM")).toBe("KM1");
  });

  it("duplicates a placed instance with an independent edit state, free position, and unique reference", () => {
    const first = { id: "lamp-1", definitionId: "user.drawn-symbol", reference: "U1", displayName: "Panel lamp", x: 360, y: 280, rotation: 90 as const, size: 1.2, draftingColor: "#7b3fa1", properties: { indication: "Run", terminalLabel1: "PLUS" }, terminalLabels: { t1: "L+", t2: "N" }, customTerminals: [{ id: "t1", label: "T1", kind: "control", direction: "bidirectional" }, { id: "t2", label: "T2", kind: "control", direction: "bidirectional" }, { id: "t3", label: "T3", kind: "control", direction: "bidirectional" }], customTerminalOffsets: { t3: { x: 44, y: -24 } }, customSymbolGraphics: [{ kind: "line", x1: -10, y1: 0, x2: 10, y2: 0, color: "#19324f", strokeWidth: 2 }], customProperties: { note: "Panel A" } };
    const source = { ...first, id: "lamp-2", reference: "U2", x: 520 };
    const copy = duplicateComponentInstance([first, source], source, "symbol-copy", "U", "free", 37);
    expect(copy).toMatchObject({ id: "symbol-copy", reference: "U3", displayName: "Panel lamp", definitionId: source.definitionId, rotation: 90, size: 1.2, draftingColor: "#7b3fa1", properties: source.properties, terminalLabels: source.terminalLabels, customProperties: source.customProperties });
    expect(copy).not.toBeNull();
    expect([copy!.x, copy!.y]).not.toEqual([source.x, source.y]);
    expect([copy!.x % 37, copy!.y % 37]).toEqual([0, 0]);
    expect(copy!.properties).not.toBe(source.properties);
    expect(copy!.terminalLabels).not.toBe(source.terminalLabels);
    expect(copy!.customTerminals).toEqual(source.customTerminals);
    expect(copy!.customTerminals).not.toBe(source.customTerminals);
    expect(copy!.customTerminalOffsets).toEqual(source.customTerminalOffsets);
    expect(copy!.customTerminalOffsets).not.toBe(source.customTerminalOffsets);
    expect(copy!.customTerminalOffsets?.t3).not.toBe(source.customTerminalOffsets?.t3);
    expect(copy!.customSymbolGraphics).toEqual(source.customSymbolGraphics);
    expect(copy!.customSymbolGraphics).not.toBe(source.customSymbolGraphics);
    expect(copy!.customProperties).not.toBe(source.customProperties);
  });

  it("resizes placed instances only when terminal and label clearance remains valid", () => {
    const document = { id: "free", name: "Free", description: "", revision: 0, wires: [], components: [
      { id: "one", definitionId: "motor.three-phase", reference: "M1", x: 180, y: 200, rotation: 0 as const, properties: {} },
      { id: "two", definitionId: "motor.three-phase", reference: "M2", x: 360, y: 200, rotation: 0 as const, properties: {} },
    ] };
    const resized = resizeComponent(document, "one", 1.5);
    expect(resized.ok).toBe(true);
    expect(resized.document.components[0].size).toBe(1.5);
    expect(resized.document.revision).toBe(1);
    expect(resizeComponent(document, "one", 2.1).ok).toBe(false);
    expect(resizeComponent(document, "one", 2).ok).toBe(false);
  });

  it("persists valid instance sizes while preserving compatibility with older project files", () => {
    const project = createStarterProject();
    project.sheets[0].document.components[0].size = 1.4;
    const parsed = parseProjectJson(JSON.stringify(project));
    expect(parsed.sheets[0].document.components[0].size).toBe(1.4);
    const legacy = JSON.parse(JSON.stringify(project));
    delete legacy.sheets[0].document.components[0].size;
    expect(parseProjectJson(JSON.stringify(legacy)).sheets[0].document.components[0].size).toBeUndefined();
    legacy.sheets[0].document.components[0].size = 2.5;
    expect(() => parseProjectJson(JSON.stringify(legacy))).toThrow("Component size must be between 0.5 and 2.");
  });

  it("keeps the six-terminal motor pin labels clear of adjacent components", () => {
    const motor = { id: "motor", definitionId: "motor.six-terminal", reference: "M1", x: 180, y: 160, rotation: 0 as const, properties: {} };
    expect(canPlaceComponent([motor], "new", 180, 280)).toBe(false);
    expect(canPlaceComponent([motor], "new", 180, 320)).toBe(true);
    expect(findOpenPlacement([], "free", "motor.six-terminal")).toEqual({ x: 180, y: 160 });
    const document = createStarDeltaCircuit();
    expect(moveComponentToGrid(document, "motor", 620, 680).ok).toBe(true);
  });

  it("keeps reference-sheet symbols inside the frame and permits placement beyond it on free sheets", () => {
    const component = { id: "one", definitionId: "motor.three-phase", reference: "M1", x: 200, y: 680, rotation: 0 as const, properties: {} };
    expect(canPlaceComponent([component], component.id, 200, 680)).toBe(true);
    expect(canPlaceComponent([{ ...component, rotation: 90 }], component.id, 200, 680, undefined, undefined, "reference")).toBe(false);
    expect(canPlaceComponent([component], component.id, 1100, 300, undefined, undefined, "reference")).toBe(false);
    expect(canPlaceComponent([component], component.id, -200, -20)).toBe(true);
    const view = { x: -600, y: -400, width: 460, height: 400 };
    const position = findOpenPlacement([], "free", component.definitionId, view)!;
    expect(position.x).toBeLessThan(0);
    expect(position.y).toBeLessThan(0);
    const next = findOpenPlacement([{ ...component, ...position }], "free", component.definitionId, view);
    expect(next).not.toBeNull();
    expect(next).not.toEqual(position);
  });
  it("snaps a drag to the grid, preserves wired endpoints and rejects unsafe drops", () => {
    const document = createAnalogLevelProject().document;
    const moved = moveComponentToGrid(document, "level", 163, 279);
    expect(moved.ok).toBe(true);
    expect(moved.document.components[0]).toMatchObject({ x: 160, y: 280 });
    expect(moved.document.wires).toEqual(document.wires);
    expect(document.components[0]).toMatchObject({ x: 140, y: 300 });
    for (const [x, y] of [[340, 300], [NaN, 300]]) {
      const rejected = moveComponentToGrid(document, "level", x, y);
      expect(rejected.ok).toBe(false);
      expect(rejected.document).toBe(document);
    }
  });
  it("moves a selected component group atomically on the grid and preserves its wires", () => {
    const base = createAnalogLevelProject().document;
    const template = base.components[0];
    const first = { ...template, id: "group-1", reference: "LT1", x: 140, y: 300 };
    const second = { ...template, id: "group-2", reference: "LT2", x: 400, y: 300 };
    const blocker = { ...template, id: "stationary", reference: "LT3", x: 820, y: 300 };
    const document = { ...base, components: [first, second, blocker] };
    const moved = moveComponentsByGrid(document, [first.id, second.id], 37, 0);
    expect(moved.ok).toBe(true);
    expect(moved.document.components.map(({ id, x, y }) => ({ id, x, y }))).toEqual([
      { id: first.id, x: 180, y: 300 }, { id: second.id, x: 440, y: 300 }, { id: blocker.id, x: 820, y: 300 },
    ]);
    expect(moved.document.wires).toEqual(document.wires);
    const blocked = moveComponentsByGrid(document, [first.id, second.id], 400, 0);
    expect(blocked.ok).toBe(false);
    expect(blocked.document).toBe(document);
  });
  it("reserves space for upright references below normal and rotated symbols", () => {
    const component = { id: "one", definitionId: "motor.three-phase", reference: "M1", x: 200, y: 200, rotation: 0 as const, properties: {} };
    expect(canPlaceComponent([component], "new", 200, 300)).toBe(false);
    expect(canPlaceComponent([component], "new", 200, 320)).toBe(true);
    const rotated = { ...component, rotation: 90 as const };
    expect(canPlaceComponent([rotated], "new", 200, 320)).toBe(false);
    expect(canPlaceComponent([rotated], "new", 200, 380)).toBe(true);
  });
  it("moves a placed component without altering terminal-level wire topology", () => {
    const project = createDolMotorStarter();
    project.components.push({ id: "motor-2", definitionId: "motor.three-phase", reference: "M2", x: 900, y: 180, rotation: 0, properties: {} });
    project.wires.push({ id: "manual-wire-21", from: { componentId: "supply", terminalId: "l1" }, to: { componentId: "motor-2", terminalId: "u1" }, points: [], netName: "MANUAL_21" });
    const moved = moveComponent(project, "motor-2", 40, -20);
    expect(moved.components.find((component) => component.id === "motor-2")).toMatchObject({ x: 940, y: 160 });
    expect(moved.wires.find((wire) => wire.id === "manual-wire-21")).toMatchObject({ from: { componentId: "supply", terminalId: "l1" }, to: { componentId: "motor-2", terminalId: "u1" } });
  });

  it("allocates clear grid positions and rejects an overlapping move", () => {
    const placed = [] as ReturnType<typeof createDolMotorStarter>["components"];
    for (let index = 0; index < 12; index += 1) {
      const position = findOpenPlacement(placed, "reference");
      expect(position).not.toBeNull();
      placed.push({ id: `placed-${index}`, definitionId: "motor.three-phase", reference: `M${index + 1}`, x: position!.x, y: position!.y, rotation: 0, properties: {} });
    }
    expect(findOpenPlacement(placed, "reference")).toBeNull();
    expect(canPlaceComponent(placed, "placed-0", placed[1].x, placed[1].y)).toBe(false);
  });

  it("removes a placed component and its connected wires together", () => {
    const project = createDolMotorStarter();
    project.components.push({ id: "motor-2", definitionId: "motor.three-phase", reference: "M2", x: 900, y: 180, rotation: 0, properties: {} });
    project.wires.push({ id: "manual-wire-21", from: { componentId: "supply", terminalId: "l1" }, to: { componentId: "motor-2", terminalId: "u1" }, points: [], netName: "MANUAL_21" });
    const result = removeComponent(project, "motor-2");

    expect(result.removedWireCount).toBe(1);
    expect(result.document.components.some((component) => component.id === "motor-2")).toBe(false);
    expect(result.document.wires.some((wire) => wire.id === "manual-wire-21")).toBe(false);
  });

  it("rotates a placed component in right angles", () => {
    const project = createDolMotorStarter();
    project.components.push({ id: "motor-2", definitionId: "motor.three-phase", reference: "M2", x: 900, y: 180, rotation: 0, properties: {} });
    expect(rotateComponent(project, "motor-2").components.find((component) => component.id === "motor-2")).toMatchObject({ rotation: 90 });
  });

  it("updates one placed-component parameter without changing another component", () => {
    const project = createDolMotorStarter();
    project.components.push({ id: "motor-2", definitionId: "motor.three-phase", reference: "M2", x: 900, y: 180, rotation: 0, properties: { ratedCurrentA: 12.5 } });
    const updated = updateComponentProperty(project, "motor-2", "ratedCurrentA", 16);
    expect(updateComponentProperty(updated, "motor-2", "ratedCurrentA", 16)).toBe(updated);
    expect(updated.revision).toBe(project.revision + 1);
    expect(updated.components.find((component) => component.id === "motor-2")?.properties).toEqual({ ratedCurrentA: 16 });
    expect(updated.components.find((component) => component.id === "motor")?.properties).toEqual(project.components.find((component) => component.id === "motor")?.properties);
  });

  it("renames, reconnects and removes a wire without changing its source", () => {
    const project = createDolMotorStarter();
    project.wires.push({ id: "manual-wire-21", from: { componentId: "supply", terminalId: "l1" }, to: { componentId: "motor", terminalId: "u1" }, points: [{ x: 200, y: 100 }], netName: "OLD" });
    const renamed = renameWire(project, "manual-wire-21", "MOTOR_L1");
    const reconnected = reconnectWire(renamed, "manual-wire-21", { componentId: "motor", terminalId: "v1" });
    expect(reconnected.wires.find((wire) => wire.id === "manual-wire-21")).toMatchObject({ from: { componentId: "supply", terminalId: "l1" }, to: { componentId: "motor", terminalId: "v1" }, netName: "MOTOR_L1", points: [] });
    expect(removeWire(reconnected, "manual-wire-21").wires.some((wire) => wire.id === "manual-wire-21")).toBe(false);
  });
});

it("creates uniquely tagged manual wires for user-defined terminal branches", () => {
  const document = createDolMotorStarter();
  const from = { componentId: "supply", terminalId: "l1" };
  const first = createManualWire(document, from, { componentId: "motor-2", terminalId: "u1" });
  document.wires.push(first);
  const second = createManualWire(document, from, { componentId: "motor-3", terminalId: "u1" });
  expect(second.id).not.toBe(first.id);
  expect(second.netName).not.toBe(first.netName);
});

it("removes dependent wire branches when their parent wire is removed", () => {
  const document = createDolMotorStarter();
  const parent = document.wires[0];
  const branch = createManualWire(document, parent.from, { componentId: "motor", terminalId: "u1" }, { wireId: parent.id, source: "from", position: .5 });
  const nested = createManualWire({ ...document, wires: [...document.wires, branch] }, parent.from, { componentId: "motor", terminalId: "v1" }, { wireId: branch.id, source: "from", position: .5 });
  const removed = removeWire({ ...document, wires: [...document.wires, branch, nested] }, parent.id);
  expect(removed.wires.map((wire) => wire.id)).not.toContain(parent.id);
  expect(removed.wires.map((wire) => wire.id)).not.toContain(branch.id);
  expect(removed.wires.map((wire) => wire.id)).not.toContain(nested.id);
});

it("removes dependent wire branches when deleting a component removes their parent", () => {
  const document = createDolMotorStarter();
  const parent = document.wires[0];
  const branch = createManualWire(document, parent.from, { componentId: "motor", terminalId: "u1" }, { wireId: parent.id, source: "from", position: .5 });
  const nested = createManualWire({ ...document, wires: [...document.wires, branch] }, branch.from, { componentId: "motor-2", terminalId: "u1" }, { wireId: branch.id, source: "from", position: .5 });
  const result = removeComponent({ ...document, wires: [...document.wires, branch, nested] }, parent.from.componentId);
  expect(result.removedWireCount).toBeGreaterThan(0);
  expect(result.document.wires.map((wire) => wire.id)).not.toContain(parent.id);
  expect(result.document.wires.map((wire) => wire.id)).not.toContain(branch.id);
  expect(result.document.wires.map((wire) => wire.id)).not.toContain(nested.id);
});


it("mirrors before rotation and preserves the same connected terminal through save and reopen", () => {
  const base = createAnalogLevelProject().document;
  const original = terminalAnchors(base).find(anchor => anchor.endpoint.componentId === "level" && anchor.endpoint.terminalId === "signal")!;
  const component = base.components.find(item => item.id === "level")!;
  const result = transformComponent(base, component.id, { kind: "mirror" });
  expect(result.ok).toBe(true);
  const reflected = terminalAnchors(result.document).find(anchor => anchor.endpoint.componentId === "level" && anchor.endpoint.terminalId === "signal")!;
  expect(reflected).toMatchObject({ x: 2 * component.x - original.x, y: original.y, endpoint: original.endpoint });
  expect(result.document.wires).toBe(base.wires);
  const project = createBlankProject();
  project.sheets[0].document = result.document;
  const reopened = parseProjectJson(JSON.stringify(project)).sheets[0].document;
  expect(terminalAnchors(reopened)).toEqual(terminalAnchors(result.document));
});
