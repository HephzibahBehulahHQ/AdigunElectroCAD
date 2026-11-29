import type { CircuitDocument, TerminalEndpoint } from "../types/electrical";
import { catalogById } from "../catalog/dolCatalog";
import { gridBreakerLeadReach, gridBreakerPolePitch, supportsGridBreakerLayout } from "../catalog/numberedBreakerPoles";
import { loadCellBridgeGridLeads } from "../catalog/hbkLoadCellCatalog";
import { controlTerminalOffset, defaultSchematicLayout, maxSchematicSymbolSize, powerTerminalOffset, rotateOffset } from "./componentGeometry";

export const endpointKey = (endpoint: TerminalEndpoint) => `${endpoint.componentId}.${endpoint.terminalId}`;

export interface TerminalAnchor {
  endpoint: TerminalEndpoint;
  x: number;
  y: number;
  power?: boolean;
  pneumatic?: boolean;
  hydraulic?: boolean;
  vertical?: boolean;
}

export const staticComponentIds = new Set(["supply", "breaker", "contactor", "overload", "motor", "control", "stop", "start"]);

export function terminalHitClip(anchor: TerminalAnchor, siblings: readonly TerminalAnchor[], radius: number) {
  const { x, y } = anchor;
  let polygon = [{ x: x - radius, y: y - radius }, { x: x + radius, y: y - radius },
    { x: x + radius, y: y + radius }, { x: x - radius, y: y + radius }];
  let clipped = false;
  for (const other of siblings) {
    const dx = other.x - x;
    const dy = other.y - y;
    const distance = Math.hypot(dx, dy);
    if (distance === 0 || distance >= 2 * radius) continue;
    clipped = true;
    const side = (point: { x: number; y: number }) => (point.x - x) * dx + (point.y - y) * dy - distance ** 2 / 2;
    polygon = polygon.flatMap((point, index) => {
      const next = polygon[(index + 1) % polygon.length];
      const a = side(point);
      const b = side(next);
      const inside = a <= 0 ? [point] : [];
      if ((a <= 0) !== (b <= 0)) {
        const t = a / (a - b);
        inside.push({ x: point.x + t * (next.x - point.x), y: point.y + t * (next.y - point.y) });
      }
      return inside;
    });
  }
  return clipped ? polygon.map(point => `${point.x},${point.y}`).join(" ") : undefined;
}

const initialSymbolSizes = new Map<string, number>();

export function initialSchematicSymbolSize(definitionId: string): number {
  const cached = initialSymbolSizes.get(definitionId);
  if (cached !== undefined) return cached;
  const definition = catalogById.get(definitionId);
  if (!definition || definition.terminals.length < 2) return 1;
  const pins = terminalAnchors({
    id: "placement-size", name: "", description: "", revision: 1, wires: [],
    components: [{ id: "sample", definitionId, reference: "", x: 0, y: 0, rotation: 0,
      schematicLayout: defaultSchematicLayout(definition.symbolId), properties: definition.propertiesSchema }],
  });
  let pitch = Infinity;
  for (const [index, pin] of pins.entries()) {
    for (const other of pins.slice(index + 1)) pitch = Math.min(pitch, Math.hypot(pin.x - other.x, pin.y - other.y));
  }
  const targetPitch = definition.symbolId === "breaker-acti9-1p" ? 120 : pins.length === 2 ? 96 : 20;
  const size = Math.max(1, Math.min(maxSchematicSymbolSize(definitionId), targetPitch / pitch));
  initialSymbolSizes.set(definitionId, size);
  return size;
}
export function terminalAnchors(document: CircuitDocument): TerminalAnchor[] {
  const anchors: TerminalAnchor[] = document.id === "reference-dol-motor-starter" ? [
    anchor("supply", "l1", 165, 100), anchor("supply", "l2", 255, 100), anchor("supply", "l3", 345, 100), anchor("supply", "pe", 445, 100),
    anchor("breaker", "l1-in", 165, 146), anchor("breaker", "l2-in", 255, 146), anchor("breaker", "l3-in", 345, 146), anchor("breaker", "l1-out", 165, 252), anchor("breaker", "l2-out", 255, 252), anchor("breaker", "l3-out", 345, 252),
    anchor("contactor", "l1-in", 165, 252), anchor("contactor", "l2-in", 255, 252), anchor("contactor", "l3-in", 345, 252), anchor("contactor", "l1-out", 165, 303), anchor("contactor", "l2-out", 255, 303), anchor("contactor", "l3-out", 345, 303), anchor("contactor", "a1", 780, 730), anchor("contactor", "a2", 834, 730), anchor("contactor", "aux-13", 375, 665), anchor("contactor", "aux-14", 610, 665),
    anchor("overload", "l1-in", 165, 370), anchor("overload", "l2-in", 255, 370), anchor("overload", "l3-in", 345, 370), anchor("overload", "t1", 165, 449), anchor("overload", "t2", 255, 449), anchor("overload", "t3", 345, 449), anchor("overload", "aux-95", 310, 730), anchor("overload", "aux-96", 375, 730),
    anchor("motor", "u1", 165, 516), anchor("motor", "v1", 255, 516), anchor("motor", "w1", 345, 516), anchor("motor", "pe", 445, 540),
    anchor("control", "line", 130, 730), anchor("control", "neutral", 130, 765), anchor("stop", "21", 170, 730), anchor("stop", "22", 280, 730), anchor("start", "13", 440, 730), anchor("start", "14", 548, 730),
  ] : [];
  for (const component of document.components.filter((item) => document.id !== "reference-dol-motor-starter" || !staticComponentIds.has(item.id))) {
    const definition = catalogById.get(component.definitionId);
    if (!definition) continue;
    (component.customTerminals ?? definition?.terminals ?? []).forEach((terminal, index) => {
      const sixTerminal = definition.id === "motor.six-terminal" || definition.simulationModelId === "six-terminal-windings";
      const x = sixTerminal ? index < 6 ? [-30, 0, 30][index % 3] : -47 : index % 2 ? 47 : -47;
      const y = sixTerminal ? index < 3 ? -42 : index < 6 ? 42 : 0 : -18 + Math.floor(index / 2) * 12;
      const power = powerTerminalOffset(definition.simulationModelId, terminal.id, Number(component.properties.poles) || 3);
      const control = power ?? controlTerminalOffset(definition.simulationModelId, terminal.id);
      const size = component.size ?? 1;
      const gridPosition = component.schematicLayout === "grid-breaker" && supportsGridBreakerLayout(definition.symbolId) && terminal.position;
      const loadCellPosition = component.schematicLayout === "grid-load-cell" && definition.symbolId === "sensor-load-cell-bridge"
        ? loadCellBridgeGridLeads.find(lead => lead.id === terminal.id)?.to : undefined;
      const terminalOffset = component.customTerminalOffsets?.[terminal.id] ?? loadCellPosition ?? (gridPosition
        ? { x: gridPosition.x * gridBreakerPolePitch / 24, y: Math.sign(gridPosition.y) * gridBreakerLeadReach }
        : terminal.position ?? control ?? { x, y });
      const offset = rotateOffset(terminalOffset.x * size * (component.mirrored ? -1 : 1), terminalOffset.y * size, component.rotation);
      const quarterTurn = component.rotation % 180 !== 0;
      const verticalAtRest = definition.simulationModelId === "catalog-variable-frequency-drive"
        ? terminal.id === "pe"
        : terminal.position?.vertical ?? Boolean((sixTerminal || power) && terminal.kind === "power");
      const vertical = verticalAtRest !== quarterTurn;
      anchors.push({ ...anchor(component.id, terminal.id, component.x + offset.x, component.y + offset.y), power: terminal.kind === "power", pneumatic: terminal.kind === "pneumatic", hydraulic: terminal.kind === "hydraulic", vertical });
    });
  }
  return anchors;
}

function anchor(componentId: string, terminalId: string, x: number, y: number): TerminalAnchor {
  return { endpoint: { componentId, terminalId }, x, y };
}


export function terminalAnchorIndex(document: CircuitDocument): Map<string, TerminalAnchor> {
  return new Map(terminalAnchors(document).map(anchor => [endpointKey(anchor.endpoint), anchor]));
}

export function terminalGridReference(document: CircuitDocument, endpoint: TerminalEndpoint): string {
  const anchorPoint = terminalAnchors(document).find((item) => item.endpoint.componentId === endpoint.componentId && item.endpoint.terminalId === endpoint.terminalId);
  return anchorPoint ? terminalAnchorGridReference(anchorPoint) : "A1";
}

export function terminalAnchorGridReference(anchorPoint: Pick<TerminalAnchor, "x" | "y">): string {
  let columnIndex = Math.max(0, Math.round(anchorPoint.x / 20));
  let column = "";
  while (columnIndex >= 0) {
    column = String.fromCharCode(65 + columnIndex % 26) + column;
    columnIndex = Math.floor(columnIndex / 26) - 1;
  }
  return `${column}${Math.floor(anchorPoint.y / 20) + 1}`;
}
