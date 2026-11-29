import type { CircuitDocument, ComponentInstance, TerminalEndpoint, Wire } from "../types/electrical";
import { componentFootprint, componentFootprintsOverlap, instanceFootprint, maxSchematicSymbolSize, panelHardwareDimensions } from "./componentGeometry";
import { defaultDrawingGrid, snapDrawingCoordinate } from "./drawingGrid";

export type PlacementLayout = "reference" | "free" | "millimetres";
type PlacementView = { x: number; y: number; width: number; height: number };
export const placementLayout = (document: CircuitDocument): PlacementLayout => document.id === "reference-dol-motor-starter" ? "reference" : document.drawingGrid?.units === "mm" ? "millimetres" : "free";

export function createManualWire(document: CircuitDocument, from: TerminalEndpoint, to: TerminalEndpoint, branch?: { wireId: string; source: "from" | "to"; position: number }): Wire {
  let index = 1;
  while (document.wires.some((wire) => wire.id === `manual-wire-${index}` || wire.netName === `MANUAL_${index}`)) index++;
  return { id: `manual-wire-${index}`, from, to, points: [], netName: `MANUAL_${index}`, ...(branch ? { branchOfWireId: branch.wireId, branchSource: branch.source, branchPosition: branch.position } : {}) };
}

export function moveComponentToGrid(document: CircuitDocument, componentId: string, x: number, y: number): { document: CircuitDocument; ok: boolean; reason?: string } {
  const component = document.components.find((item) => item.id === componentId);
  if (!component || !Number.isFinite(x) || !Number.isFinite(y)) return { document, ok: false, reason: "Invalid component position." };
  const snappedX = Math.round(x / 20) * 20; const snappedY = Math.round(y / 20) * 20;
  if (!canPlaceComponent(document.components, componentId, snappedX, snappedY, undefined, undefined, placementLayout(document))) return { document, ok: false, reason: "Move blocked: symbol or label clearance is unavailable." };
  if (component.x === snappedX && component.y === snappedY) return { document, ok: true };
  return { document: moveComponent(document, componentId, snappedX - component.x, snappedY - component.y), ok: true };
}

export function moveComponentsByGrid(document: CircuitDocument, componentIds: string[], deltaX: number, deltaY: number): { document: CircuitDocument; ok: boolean; reason?: string } {
  return moveComponentsByOffset(document, componentIds, Math.round(deltaX / 20) * 20, Math.round(deltaY / 20) * 20);
}

export function moveComponentsByOffset(document: CircuitDocument, componentIds: string[], dx: number, dy: number, dragPrecision?: number): { document: CircuitDocument; ok: boolean; reason?: string } {
  const ids = [...new Set(componentIds)];
  if (!ids.length || !Number.isFinite(dx) || !Number.isFinite(dy)) return { document, ok: false, reason: "Select components and enter a finite movement." };
  const selected = document.components.filter((component) => ids.includes(component.id));
  if (selected.length !== ids.length) return { document, ok: false, reason: "One or more selected components no longer exist." };
  if (dx === 0 && dy === 0) return { document, ok: true };
  const selectedIds = new Set(ids);
  const stationary = document.components.filter((component) => !selectedIds.has(component.id));
  const moved = new Map(selected.map((component) => {
    const x = component.x + dx;
    const y = component.y + dy;
    return [component.id, {
      ...component,
      x: dx === 0 || dragPrecision === undefined ? x : Number(x.toFixed(dragPrecision)),
      y: dy === 0 || dragPrecision === undefined ? y : Number(y.toFixed(dragPrecision)),
    }];
  }));
  if (selected.every((component) => {
    const position = moved.get(component.id);
    return position?.x === component.x && position?.y === component.y;
  })) return { document, ok: true };
  for (const component of moved.values()) {
    if (!canPlaceComponent([...stationary, component], component.id, component.x, component.y, undefined, undefined, placementLayout(document))) {
      return { document, ok: false, reason: "Move blocked: selected symbols need clear space at the destination." };
    }
  }
  return {
    document: { ...document, revision: document.revision + 1, components: document.components.map((component) => moved.get(component.id) ?? component) },
    ok: true,
  };
}


export function moveComponent(document: CircuitDocument, componentId: string, deltaX: number, deltaY: number): CircuitDocument {
  const component = document.components.find((item) => item.id === componentId);
  if (!component) return document;
  return {
    ...document,
    revision: document.revision + 1,
    components: document.components.map((item) => item.id === componentId ? { ...item, x: item.x + deltaX, y: item.y + deltaY } : item),
  };
}

export function rotateComponent(document: CircuitDocument, componentId: string, requestedRotation?: ComponentInstance["rotation"]): CircuitDocument {
  const component = document.components.find((item) => item.id === componentId);
  if (!component) return document;
  const rotation = requestedRotation ?? (component.rotation === 270 ? 0 : (component.rotation + 90) as 90 | 180 | 270);
  if (rotation === component.rotation) return document;
  return { ...document, revision: document.revision + 1, components: document.components.map((item) => item.id === componentId ? { ...item, rotation } : item) };
}

export type ComponentTransform =
  | { kind: "resize"; size: number }
  | { kind: "rotate"; rotation: ComponentInstance["rotation"] }
  | { kind: "mirror"; axis?: "horizontal" | "vertical" };

export function transformComponent(document: CircuitDocument, componentId: string, transform: ComponentTransform, clearanceComponents = document.components): { document: CircuitDocument; ok: boolean; reason?: string } {
  if (transform.kind === "resize") return resizeComponent(document, componentId, transform.size);
  const component = document.components.find((item) => item.id === componentId);
  if (component && transform.kind === "mirror") {
    if (placementLayout(document) === "millimetres" && !component.customSymbolGraphics?.length && panelHardwareDimensions(component.definitionId, component.properties)) {
      return { document, ok: false, reason: "This symmetric panel envelope has no distinct mirrored view." };
    }
    const rotation = transform.axis
      ? ((360 + (transform.axis === "vertical" ? 180 : 0) - component.rotation) % 360) as ComponentInstance["rotation"]
      : component.rotation;
    const candidate = { ...component, rotation, mirrored: !component.mirrored };
    const clearance = clearanceComponents.map(item => item.id === componentId ? candidate : item);
    if (!canPlaceComponent(clearance, componentId, candidate.x, candidate.y, undefined, undefined, placementLayout(document))) {
      return { document, ok: false, reason: "Mirror blocked by symbol or terminal clearance." };
    }
    return { ok: true, document: { ...document, revision: document.revision + 1,
      components: document.components.map(item => item.id === componentId ? candidate : item) } };
  }
  if (!component || transform.kind !== "rotate" || ![0, 90, 180, 270].includes(transform.rotation)) return { document, ok: false, reason: "Choose a valid right-angle rotation." };
  const candidate = { ...component, rotation: transform.rotation };
  const clearance = clearanceComponents.map((item) => item.id === componentId ? candidate : item);
  if (!canPlaceComponent(clearance, componentId, component.x, component.y, undefined, undefined, placementLayout(document))) return { document, ok: false, reason: "Rotation blocked by symbol or label clearance." };
  return { document: rotateComponent(document, componentId, transform.rotation), ok: true };
}

export function updateComponentProperty(document: CircuitDocument, componentId: string, property: string, value: string | number | boolean): CircuitDocument {
  const component = document.components.find((item) => item.id === componentId);
  if (!component || component.properties[property] === value) return document;
  return {
    ...document,
    revision: document.revision + 1,
    components: document.components.map((component) => component.id === componentId ? {
      ...component,
      properties: { ...component.properties, [property]: value },
    } : component),
  };
}

export function renameWire(document: CircuitDocument, wireId: string, netName: string): CircuitDocument {
  if (!document.wires.some((wire) => wire.id === wireId)) return document;
  return { ...document, revision: document.revision + 1, wires: document.wires.map((wire) => wire.id === wireId ? { ...wire, netName } : wire) };
}

export function reconnectWire(document: CircuitDocument, wireId: string, target: TerminalEndpoint, side: "from" | "to" = "to"): CircuitDocument {
  const current = document.wires.find((wire) => wire.id === wireId);
  if (!current || sameEndpoint(current[side], target)) return document;
  const replacement: Wire = { ...current, [side]: target, points: [] };
  if (side === "from") {
    delete replacement.branchOfWireId;
    delete replacement.branchSource;
    delete replacement.branchPosition;
  }
  const replacements = new Map<string, Wire>([[wireId, replacement]]);
  const branchesByParent = new Map<string, Wire[]>();
  for (const wire of document.wires) {
    if (!wire.branchOfWireId) continue;
    const siblings = branchesByParent.get(wire.branchOfWireId) ?? [];
    siblings.push(wire);
    branchesByParent.set(wire.branchOfWireId, siblings);
  }
  const pending = [replacement];
  while (pending.length) {
    const parent = pending.pop()!;
    for (const branch of branchesByParent.get(parent.id) ?? []) {
      const anchor = parent[branch.branchSource ?? "from"];
      if (replacements.has(branch.id) || sameEndpoint(branch.from, anchor)) continue;
      const next = { ...branch, from: anchor };
      replacements.set(next.id, next);
      pending.push(next);
    }
  }
  return { ...document, revision: document.revision + 1, wires: document.wires.map((wire) => replacements.get(wire.id) ?? wire) };
}

function sameEndpoint(left: TerminalEndpoint, right: TerminalEndpoint): boolean {
  return left.componentId === right.componentId && left.terminalId === right.terminalId;
}

export function removeWire(document: CircuitDocument, wireId: string): CircuitDocument {
  if (!document.wires.some((wire) => wire.id === wireId)) return document;
  const removed = new Set([wireId]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const wire of document.wires) if (wire.branchOfWireId && removed.has(wire.branchOfWireId) && !removed.has(wire.id)) { removed.add(wire.id); changed = true; }
  }
  return { ...document, revision: document.revision + 1, wires: document.wires.filter((wire) => !removed.has(wire.id)) };
}

export function findOpenPlacement(components: ComponentInstance[], layout: PlacementLayout, definitionId?: string, view?: PlacementView, instance?: ComponentInstance, size = instance?.size ?? 1): { x: number; y: number } | null {
  const candidates = instance ? [...components, instance] : components;
  const fits = (x: number, y: number) => canPlaceComponent(candidates, instance?.id ?? "", x, y, definitionId, size, layout);
  if (layout !== "reference" && view) {
    const footprint = placementFootprint(instance, 0, 0, definitionId, size, layout);
    const firstX = Math.ceil((view.x - footprint.left + 12) / 20) * 20;
    const firstY = Math.ceil((view.y - footprint.top + 12) / 20) * 20;
    const lastX = view.x + view.width - footprint.right - 12;
    const lastY = view.y + view.height - footprint.bottom - 12;
    const stepX = Math.ceil((footprint.right - footprint.left + 20) / 20) * 20;
    const stepY = Math.ceil((footprint.bottom - footprint.top + 20) / 20) * 20;
    for (let y = firstY; y <= lastY; y += stepY) {
      for (let x = firstX; x <= lastX; x += stepX) {
        if (fits(x, y)) return { x, y };
      }
    }
    return null;
  }
  const columns = layout === "reference" ? [940, 800, 660] : [180, 360, 540, 720, 900];
  const rows = layout === "reference" ? [140, 260, 380, 500] : [160, 280, 400, 520, 640];
  for (const x of columns) {
    for (const y of rows) {
      if (fits(x, y)) return { x, y };
    }
  }
  return null;
}

export function canPlaceComponent(components: ComponentInstance[], componentId: string, x: number, y: number, definitionId?: string, size?: number, layout: PlacementLayout = "free"): boolean {
  const moving = components.find((component) => component.id === componentId);
  const movingDefinitionId = definitionId ?? moving?.definitionId;
  const movingSize = size ?? moving?.size ?? 1;
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(movingSize) || movingSize < .5 || movingSize > maxSchematicSymbolSize(movingDefinitionId)) return false;
  const bounds = placementFootprint(moving, x, y, movingDefinitionId, movingSize, layout);
  if (layout === "reference" && (bounds.left < 10 || bounds.right > 1090 || bounds.top < 90 || bounds.bottom > 770)) return false;
  return components.every((component) => component.id === componentId || !componentFootprintsOverlap(bounds, instanceFootprint(component, layout === "millimetres")));
}

function placementFootprint(instance: ComponentInstance | undefined, x: number, y: number, definitionId: string | undefined, size: number, layout: PlacementLayout) {
  const rotation = instance?.rotation ?? 0;
  if (definitionId && (instance || layout === "millimetres")) {
    return instanceFootprint({ id: "", reference: "", properties: {}, ...instance, definitionId, x, y, rotation, size }, layout === "millimetres");
  }
  return componentFootprint(x, y, rotation, definitionId, size);
}

export function nextComponentReference(components: ComponentInstance[], referencePrefix: string): string {
  const usedReferences = new Set(components.map((component) => component.reference.toLowerCase()));
  let suffix = 1;
  while (usedReferences.has(`${referencePrefix}${suffix}`.toLowerCase())) suffix += 1;
  return `${referencePrefix}${suffix}`;
}

export function duplicateComponentInstance(components: ComponentInstance[], source: ComponentInstance, id: string, referencePrefix: string, layout: PlacementLayout = "free", snapSpacing: number | null = null): ComponentInstance | null {
  if (components.some((component) => component.id === id) || !components.some((component) => component.id === source.id)) return null;
  const reference = nextComponentReference(components, referencePrefix);
  const candidateId = `__duplicate_candidate__${id}`;
  const candidate: ComponentInstance = { ...source, id: candidateId };
  const augmented = [...components, candidate];
  const positions = duplicatePlacementOffsets(source, snapSpacing);
  for (const [dx, dy] of positions) {
    const x = source.x + dx; const y = source.y + dy;
    if (canPlaceComponent(augmented, candidateId, x, y, undefined, undefined, layout)) {
      return { ...source, id, reference, x, y, properties: { ...source.properties }, ...(source.terminalLabels ? { terminalLabels: { ...source.terminalLabels } } : {}), ...(source.customTerminals ? { customTerminals: source.customTerminals.map((terminal) => ({ ...terminal })) } : {}), ...(source.customTerminalOffsets ? { customTerminalOffsets: Object.fromEntries(Object.entries(source.customTerminalOffsets).map(([terminalId, point]) => [terminalId, { ...point }])) } : {}), ...(source.customSymbolGraphics ? { customSymbolGraphics: source.customSymbolGraphics.map((graphic) => ({ ...graphic, ...(graphic.points ? { points: graphic.points.map((point) => ({ ...point })) } : {}) })) } : {}), ...(source.customProperties ? { customProperties: { ...source.customProperties } } : {}) };
    }
  }
  return null;
}

export type ComponentClipboard = Pick<CircuitDocument, "components" | "wires">;

export function copyComponentSelection(document: CircuitDocument, ids: readonly string[]): ComponentClipboard {
  const selected = new Set(ids);
  const components = document.components.filter(component => selected.has(component.id));
  const candidates = document.wires.filter(wire => selected.has(wire.from.componentId) && selected.has(wire.to.componentId));
  const wires = candidates.filter(wire => !wire.branchOfWireId);
  const included = new Set(wires.map(wire => wire.id));
  for (let added = true; added;) {
    added = false;
    for (const wire of candidates) {
      if (wire.branchOfWireId && included.has(wire.branchOfWireId) && !included.has(wire.id)) {
        wires.push(wire);
        included.add(wire.id);
        added = true;
      }
    }
  }
  return structuredClone({ components, wires });
}

export function pasteComponentSelection(document: CircuitDocument, clipboard: ComponentClipboard, prefix: string, referencePrefix: (source: ComponentInstance) => string): ComponentClipboard | null {
  const layout = placementLayout(document);
  if (!clipboard.components.length || layout === "reference") return null;
  const ids = new Map(clipboard.components.map(({ id }, index) => [id, `${prefix}-component-${index}`]));
  const wireIds = new Map(clipboard.wires.map(({ id }, index) => [id, `${prefix}-wire-${index}`]));
  const availableLayers = new Set(document.draftingLayers?.filter(layer => !layer.locked && !layer.hidden).map(layer => layer.id));
  const grid = document.drawingGrid ?? defaultDrawingGrid;
  for (const [dx, dy] of duplicatePlacementOffsets(clipboard.components[0], grid.snapEnabled ? grid.snapSpacing : null)) {
    const placed: ComponentInstance[] = [];
    for (const source of clipboard.components) {
      const candidate = { ...source, id: ids.get(source.id)!, x: source.x + dx, y: source.y + dy,
        layerId: source.layerId && availableLayers.has(source.layerId) ? source.layerId : undefined,
        reference: nextComponentReference([...document.components, ...placed], referencePrefix(source)) };
      if (!canPlaceComponent([...document.components, ...placed, candidate], candidate.id, candidate.x, candidate.y, undefined, undefined, layout)) break;
      placed.push(candidate);
    }
    if (placed.length !== clipboard.components.length) continue;
    return {
      components: placed,
      wires: clipboard.wires.map(wire => ({
        ...wire, id: wireIds.get(wire.id)!,
        layerId: wire.layerId && availableLayers.has(wire.layerId) ? wire.layerId : undefined,
        from: { ...wire.from, componentId: ids.get(wire.from.componentId)! },
        to: { ...wire.to, componentId: ids.get(wire.to.componentId)! },
        points: wire.points.map(point => ({ x: point.x + dx, y: point.y + dy })),
        branchOfWireId: wire.branchOfWireId ? wireIds.get(wire.branchOfWireId) : undefined,
      })),
    };
  }
  return null;
}

function duplicatePlacementOffsets(anchor: ComponentInstance, snapSpacing: number | null) {
  const step = Math.max(40, snapSpacing ?? 0);
  const offsets: Array<[number, number]> = [];
  for (let index = 1; index <= 10; index++) {
    const distance = step * index;
    offsets.push([distance, distance], [0, distance], [-distance, distance], [distance, 0], [-distance, 0], [0, -distance], [distance, -distance], [-distance, -distance]);
  }
  return snapSpacing === null ? offsets : offsets.map(([x, y]) => [
    snapDrawingCoordinate(anchor.x + x, snapSpacing) - anchor.x,
    snapDrawingCoordinate(anchor.y + y, snapSpacing) - anchor.y,
  ] as const);
}

export function resizeComponent(document: CircuitDocument, componentId: string, size: number): { document: CircuitDocument; ok: boolean; reason?: string } {
  const component = document.components.find((item) => item.id === componentId);
  if (!component || !Number.isFinite(size) || size < .5 || size > maxSchematicSymbolSize(component.definitionId)) return { document, ok: false, reason: `Symbol size must be between 50% and ${(component ? maxSchematicSymbolSize(component.definitionId) : 2) * 100}%.` };
  if (placementLayout(document) === "millimetres" && !component.customSymbolGraphics?.length && panelHardwareDimensions(component.definitionId, component.properties)) {
    return { document, ok: false, reason: "Edit the hardware dimensions in Properties to resize this part." };
  }
  if (!canPlaceComponent(document.components, componentId, component.x, component.y, component.definitionId, size, placementLayout(document))) return { document, ok: false, reason: "Resize blocked: the symbol, terminals and labels need more clear space." };
  if ((component.size ?? 1) === size) return { document, ok: true };
  return { document: { ...document, revision: document.revision + 1, components: document.components.map((item) => item.id === componentId ? { ...item, size } : item) }, ok: true };
}

export function positionCustomTerminal(document: CircuitDocument, componentId: string, terminalId: string, offset: { x: number; y: number }): { document: CircuitDocument; ok: true } | { document: CircuitDocument; ok: false; reason: string } {
  const component = document.components.find((item) => item.id === componentId);
  if (!component?.customTerminals?.some((terminal) => terminal.id === terminalId) || !/^t[3-8]$/.test(terminalId)) {
    return { document, ok: false, reason: "Select an added terminal to position." };
  }
  if (![offset.x, offset.y].every((value) => Number.isFinite(value) && Math.abs(value) <= 60)) {
    return { document, ok: false, reason: "Added terminal offsets must be between -60 and 60 units." };
  }
  const previous = component.customTerminalOffsets?.[terminalId];
  if (previous?.x === offset.x && previous.y === offset.y) return { document, ok: true };
  const candidate = { ...component, customTerminalOffsets: { ...component.customTerminalOffsets, [terminalId]: offset } };
  const components = document.components.map((item) => item.id === componentId ? candidate : item);
  if (!canPlaceComponent(components, componentId, candidate.x, candidate.y, undefined, undefined, placementLayout(document))) {
    return { document, ok: false, reason: "Terminal move blocked: the new anchor needs clear space." };
  }
  return { document: { ...document, components, revision: document.revision + 1 }, ok: true };
}

export function removeComponent(document: CircuitDocument, componentId: string): { document: CircuitDocument; removedWireCount: number } {
  if (!document.components.some((component) => component.id === componentId)) return { document, removedWireCount: 0 };
  const removedRoots = document.wires.filter((wire) => wire.from.componentId === componentId || wire.to.componentId === componentId).map((wire) => wire.id);
  const removed = new Set(removedRoots);
  let changed = true;
  while (changed) {
    changed = false;
    for (const wire of document.wires) if (wire.branchOfWireId && removed.has(wire.branchOfWireId) && !removed.has(wire.id)) { removed.add(wire.id); changed = true; }
  }
  const wires = document.wires.filter((wire) => !removed.has(wire.id));
  return { document: { ...document, revision: document.revision + 1, components: document.components.filter((component) => component.id !== componentId), wires }, removedWireCount: document.wires.length - wires.length };
}
