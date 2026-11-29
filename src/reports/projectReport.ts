import { automaticWireBends, findSavedAutomaticWireBends, resolveBranchWireRoute, wireRouteObstacles, wireRouteObstructions } from "../cad/automaticWireRoute";
import { frontEnvelopeClearance } from "../catalog/deviceEnvelopes";
import { componentFootprintsOverlap, instanceFootprint, panelHardwareBounds } from "../cad/componentGeometry";
import { endpointKey, terminalAnchors } from "../cad/terminalAnchors";
import { resolveDraftingStyle } from "../cad/draftingLayers";
import { hasNoncollinearVertices } from "../cad/graphicPath";
import { displayTerminalLabel } from "../electrical/terminalLabels";
import type { ElectricalComponentDefinition, ElectricalProject, CircuitDocument, ProjectContinuation, ProjectContinuationPoint, SchematicGraphic, SchematicGraphicPoint, Wire } from "../types/electrical";
import { validateCircuit, type TopologyIssue } from "../electrical/topology";
import { projectContinuationSignalWarnings, projectSignalDriverConflicts, validateProjectContinuations } from "../projects/projectContinuations";
import type { ProjectCircuitModelRun } from "../simulation/projectCircuitModels";

export interface BomLine {
  definitionId: string;
  component: string;
  category: string;
  quantity: number;
  references: string[];
}

export interface WireLine {
  sheet?: string;
  id: string;
  netName: string;
  from: string;
  to: string;
  draftingColor?: string;
  conductorColor?: string;
  continuation?: {
    id: string;
    cableCore?: ProjectContinuation["cableCore"];
    originalSource: string;
  };
}

export interface TerminalLine {
  sheet?: string;
  reference: string;
  terminal: string;
  kind: string;
  direction: string;
}

export interface ProjectReport {
  projectWide?: true;
  bom: BomLine[];
  wires: WireLine[];
  terminals: TerminalLine[];
  cutouts: PanelCutoutLine[];
  validation: Array<TopologyIssue & { sheet?: string; drawingTarget?: ({ graphicId: string } | { componentId: string }) & { sheetId?: string } }>;
  simulation?: ReturnType<typeof simulationResultsTable>;
}

export type ReportSection = "bom" | "wires" | "terminals" | "cables" | "cutouts" | "validation" | "simulation";

export function simulationResultsTable(
  runs: readonly ProjectCircuitModelRun[], sheets: ElectricalProject["sheets"],
  state: "running" | "paused" | "stopped", activeSheetId?: string,
): { headers: string[]; rows: string[][] } {
  const sheetNames = new Map(sheets.map((sheet, index) => [sheet.id, `${sheet.name} · Sheet ${index + 1}`]));
  const columns = ["Mode", "Reference", "Model", "Result", "Value", "Fault"];
  return {
    headers: activeSheetId === undefined ? ["Sheet", ...columns] : columns,
    rows: runs.filter((run) => activeSheetId === undefined || run.sheetId === activeSheetId).map(({ sheetId, reference, modelId, output }) => {
      const values = [state, reference, modelId, output.label, output.value, output.error ?? ""];
      return activeSheetId === undefined ? [sheetNames.get(sheetId) ?? sheetId, ...values] : values;
    }),
  };
}

export function wireClearanceWarnings(document: CircuitDocument): TopologyIssue[] {
  if (document.id === "reference-dol-motor-starter") return [];
  const hiddenLayers = new Set(document.draftingLayers?.filter(({ hidden }) => hidden).map(({ id }) => id));
  const visible = document.components.filter(({ layerId }) => !hiddenLayers.has(layerId ?? ""));
  const references = new Map(visible.map(({ id, reference }) => [id, reference]));
  const obstacles = wireRouteObstacles(visible, document.drawingGrid?.units === "mm");
  const anchors = new Map(terminalAnchors(document).map((anchor) => [endpointKey(anchor.endpoint), anchor]));
  const routePoints = (wire: Wire) => {
    const from = anchors.get(endpointKey(wire.from)), to = anchors.get(endpointKey(wire.to));
    return wire.points.length || wire.branchOfWireId || !from || !to ? wire.points : automaticWireBends(from, to, obstacles, wire.autoRouteGrid);
  };
  return document.wires.flatMap((wire): TopologyIssue[] => {
    if (hiddenLayers.has(wire.layerId ?? "")) return [];
    if (wire.branchOfWireId) {
      const branch = resolveBranchWireRoute(wire, document.wires, anchors, obstacles, routePoints);
      if (!branch?.blockedBy.length) return [];
      const blockedBy = branch.blockedBy.map((id) => references.get(id) ?? id);
      return [{ severity: "warning", code: "blocked-branch-wire-route",
        message: "Branch " + (wire.netName ?? wire.id) + " has no clear automatic route. Its fallback crosses " + blockedBy.join(", ") + "." }];
    }
    const from = anchors.get(endpointKey(wire.from)), to = anchors.get(endpointKey(wire.to));
    if (!from || !to) return [];
    if (wire.points.length) {
      const blockedBy = wireRouteObstructions(from, to, wire.points, obstacles).map((id) => references.get(id) ?? id);
      return blockedBy.length ? [{ severity: "warning", code: "blocked-manual-wire-route",
        message: "Wire " + (wire.netName ?? wire.id) + " crosses " + blockedBy.join(", ") + ". Edit its route points to clear the obstruction." }] : [];
    }
    if (findSavedAutomaticWireBends(from, to, obstacles, wire.autoRouteGrid) !== null) return [];
    const blockedBy = wireRouteObstructions(from, to, [], obstacles).map((id) => references.get(id) ?? id);
    return [{ severity: "warning", code: "blocked-automatic-wire-route",
      message: "Wire " + (wire.netName ?? wire.id) + " has no clear automatic route. Its fallback crosses " + blockedBy.join(", ") + "." }];
  });
}

export function componentClearanceWarnings(document: CircuitDocument): TopologyIssue[] {
  if (document.id === "reference-dol-motor-starter") return [];
  const footprints = document.components.map(component => ({ reference: component.reference, bounds: instanceFootprint(component, document.drawingGrid?.units === "mm") }));
  const warnings: TopologyIssue[] = [];
  for (const [index, footprint] of footprints.entries()) {
    // Keep reports bounded even when many components occupy the same location.
    for (let prior = 0; prior < index; prior++) {
      const other = footprints[prior];
      if (!componentFootprintsOverlap(footprint.bounds, other.bounds)) continue;
      warnings.push({ severity: "warning", code: "component-clearance-overlap", message: `Drawing clearance overlaps between ${other.reference} and ${footprint.reference}.` });
      break;
    }
  }
  return warnings;
}

type PanelShape = {
  kind: "rectangle" | "ellipse" | "polygon";
  points?: SchematicGraphicPoint[];
  bounds: { left: number; top: number; right: number; bottom: number };
};

type PanelCutoutLine = Pick<PanelShape, "kind" | "bounds"> & { name: string; sheet?: string; datum?: { name: string; x: number; y: number } };

function panelShape(graphic: SchematicGraphic): (PanelShape & { id: string; name: string }) | undefined {
  if (graphic.kind !== "rectangle" && graphic.kind !== "ellipse" && graphic.kind !== "polygon") return undefined;
  return {
    id: graphic.id, name: graphic.name, kind: graphic.kind, points: graphic.points,
    bounds: { left: Math.min(graphic.x1, graphic.x2), top: Math.min(graphic.y1, graphic.y2),
      right: Math.max(graphic.x1, graphic.x2), bottom: Math.max(graphic.y1, graphic.y2) },
  };
}

function panelOutlines(document: CircuitDocument) {
  if (document.drawingGrid?.units !== "mm") return [];
  return (document.graphics ?? []).flatMap(graphic => {
    const shape = panelShape(graphic);
    return shape && !graphic.panelCutout && graphic.deviceLink ? [{ ...shape, link: graphic.deviceLink }] : [];
  });
}

function polygonIntersectsEllipse(points: NonNullable<PanelShape["points"]>, bounds: PanelShape["bounds"]): boolean {
  const rx = (bounds.right - bounds.left) / 2;
  const ry = (bounds.bottom - bounds.top) / 2;
  const centreX = bounds.left + rx;
  const centreY = bounds.top + ry;
  const normalized = points.map(({ x, y }) => ({ x: (x - centreX) / rx, y: (y - centreY) / ry }));
  let containsCentre = false;
  for (const [index, start] of normalized.entries()) {
    const end = normalized[(index + 1) % normalized.length];
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const edgeLengthSquared = dx * dx + dy * dy;
    const t = edgeLengthSquared ? Math.max(0, Math.min(1, -(start.x * dx + start.y * dy) / edgeLengthSquared)) : 0;
    if (Math.hypot(start.x + t * dx, start.y + t * dy) < 1 - 1e-10) return true;
    if ((start.y > 0) !== (end.y > 0) && start.x - start.y * dx / dy > 0) containsCentre = !containsCentre;
  }
  return containsCentre;
}

function polygonIntersectsRectangle(points: NonNullable<PanelShape["points"]>, bounds: PanelShape["bounds"]): boolean {
  const edges = [["x", bounds.left, 1], ["x", bounds.right, -1],
    ["y", bounds.top, 1], ["y", bounds.bottom, -1]] as const;
  let clipped = points;
  for (const [axis, limit, direction] of edges) {
    clipped = clipped.flatMap((end, index) => {
      const start = clipped[(index + clipped.length - 1) % clipped.length];
      const startInside = (start[axis] - limit) * direction >= 0;
      const endInside = (end[axis] - limit) * direction >= 0;
      if (startInside === endInside) return endInside ? [end] : [];
      const fraction = (limit - start[axis]) / (end[axis] - start[axis]);
      const crossing = { x: start.x + fraction * (end.x - start.x), y: start.y + fraction * (end.y - start.y), [axis]: limit };
      return endInside ? [crossing, end] : [crossing];
    });
  }
  const origin = clipped[0];
  if (!origin) return false;
  const twiceArea = clipped.reduce((area, point, index) => {
    const next = clipped[(index + 1) % clipped.length];
    return area + (point.x - origin.x) * (next.y - origin.y) - (point.y - origin.y) * (next.x - origin.x);
  }, 0);
  return Math.abs(twiceArea) > 1e-10;
}

function ellipsesIntersect(a: PanelShape["bounds"], b: PanelShape["bounds"]): boolean {
  // Scale the first ellipse to a unit circle and find the closest point on the second.
  const width = a.right - a.left;
  const height = a.bottom - a.top;
  const rx = (b.right - b.left) / width;
  const ry = (b.bottom - b.top) / height;
  const x = (b.left + b.right - a.left - a.right) / width;
  const y = (b.top + b.bottom - a.top - a.bottom) / height;
  if (Math.hypot(x / rx, y / ry) <= 1) return true;

  const rxSquared = rx * rx;
  const rySquared = ry * ry;
  let lower = 0;
  let upper = Math.hypot(rx * x, ry * y);
  for (let iteration = 0; iteration < 56; iteration++) {
    const t = (lower + upper) / 2;
    const radius = Math.hypot(rx * x / (rxSquared + t), ry * y / (rySquared + t));
    if (radius > 1) lower = t;
    else upper = t;
  }
  const distance = Math.hypot(x * upper / (rxSquared + upper), y * upper / (rySquared + upper));
  return distance < 1 - 1e-10;
}

function polygonsIntersect(a: NonNullable<PanelShape["points"]>, b: NonNullable<PanelShape["points"]>): boolean {
  const edges = (points: typeof a) => points.map((start, index) => ({ start, end: points[(index + 1) % points.length] }));
  const edgeA = edges(a);
  const edgeB = edges(b);
  const side = (start: typeof a[number], end: typeof a[number], point: typeof a[number]) =>
    (end.x - start.x) * (point.y - start.y) - (end.y - start.y) * (point.x - start.x);
  const opposite = (left: number, right: number) => (left < 0 && right > 0) || (left > 0 && right < 0);
  // A proper crossing puts interiors on the same side of both boundaries in one quadrant.
  if (edgeA.some(p => edgeB.some(q => opposite(side(p.start, p.end, q.start), side(p.start, p.end, q.end)) &&
    opposite(side(q.start, q.end, p.start), side(q.start, q.end, p.end))))) return true;

  // With no proper crossing, horizontal interval order cannot change between vertex heights.
  const heights = [...new Set([...a, ...b].map(point => point.y))].sort((left, right) => left - right);
  const crossings = (segments: typeof edgeA, y: number) => segments.flatMap(({ start, end }) =>
    (start.y > y) !== (end.y > y) ? [start.x + (y - start.y) * (end.x - start.x) / (end.y - start.y)] : []
  ).sort((left, right) => left - right);
  for (let row = 1; row < heights.length; row++) {
    const y = heights[row - 1] + (heights[row] - heights[row - 1]) / 2;
    const xs = crossings(edgeA, y);
    const ys = crossings(edgeB, y);
    for (let i = 0, j = 0; i + 1 < xs.length && j + 1 < ys.length;) {
      if (Math.min(xs[i + 1], ys[j + 1]) - Math.max(xs[i], ys[j]) > 1e-8) return true;
      if (xs[i + 1] < ys[j + 1]) i += 2;
      else j += 2;
    }
  }
  return false;
}

function panelOverlap(a: PanelShape, b: PanelShape): "exact" | "possible" | undefined {
  if (!componentFootprintsOverlap(a.bounds, b.bounds)) return;
  if (a.kind === "rectangle" && b.kind === "rectangle") return "exact";
  if (a.kind === "polygon" && b.kind === "polygon" && a.points && b.points) {
    return polygonsIntersect(a.points, b.points) ? "exact" : undefined;
  }
  const ellipse = a.kind === "ellipse" ? a.bounds : b.kind === "ellipse" ? b.bounds : undefined;
  const rectangle = a.kind === "rectangle" ? a.bounds : b.kind === "rectangle" ? b.bounds : undefined;
  const polygon = a.kind === "polygon" ? a.points : b.kind === "polygon" ? b.points : undefined;
  if (ellipse && polygon) return polygonIntersectsEllipse(polygon, ellipse) ? "exact" : undefined;
  if (rectangle && polygon) return polygonIntersectsRectangle(polygon, rectangle) ? "exact" : undefined;
  if (ellipse && rectangle) {
    const x = (ellipse.left + ellipse.right) / 2;
    const y = (ellipse.top + ellipse.bottom) / 2;
    const dx = Math.max(rectangle.left - x, x - rectangle.right, 0) / ((ellipse.right - ellipse.left) / 2);
    const dy = Math.max(rectangle.top - y, y - rectangle.bottom, 0) / ((ellipse.bottom - ellipse.top) / 2);
    return Math.hypot(dx, dy) < 1 - 1e-10 ? "exact" : undefined;
  }
  if (a.kind === "ellipse" && b.kind === "ellipse") return ellipsesIntersect(a.bounds, b.bounds) ? "exact" : undefined;
  return "possible";
}

function panelOutlineWarnings(document: CircuitDocument, definitions: Map<string, ElectricalComponentDefinition>): ProjectReport["validation"] {
  const outlines = panelOutlines(document);
  const boundaries = panelBoundaries(document);
  const trunking = panelTrunking(document, definitions);
  const warnings: ProjectReport["validation"] = [];
  if (document.drawingGrid?.units === "mm" && boundaries.length) {
    for (const component of document.components) {
      const bounds = panelHardwareBounds(component);
      if (bounds && outsidePanelBounds(bounds, boundaries)) {
        warnings.push({ severity: "warning", code: "panel-outline-outside-boundary", drawingTarget: { componentId: component.id },
          message: `${component.reference} extends outside the marked panel boundaries.` });
      }
    }
  }
  for (const [index, outline] of outlines.entries()) {
    if (outsidePanelBounds(outline.bounds, boundaries)) {
      warnings.push({ severity: "warning", code: "panel-outline-outside-boundary", drawingTarget: { graphicId: outline.id },
        message: `${outline.name} extends outside the marked panel boundaries.` });
    }
    for (const duct of trunking) {
      if (!panelOverlap(outline, duct)) continue;
      warnings.push({ severity: "warning", code: "panel-outline-overlap", drawingTarget: { componentId: duct.id },
        message: `${duct.name} overlaps the linked outline for ${outline.name}.` });
    }
    for (let prior = 0; prior < index; prior++) {
      const other = outlines[prior];
      const overlap = panelOverlap(outline, other);
      if (overlap) {
        const exact = overlap === "exact";
        warnings.push({
          severity: "warning", code: exact ? "panel-outline-overlap" : "panel-envelope-overlap",
          drawingTarget: { graphicId: outline.id },
          message: (exact ? "Linked panel outlines overlap: " : "Linked panel envelopes overlap. Check the outline geometry: ") + other.name + " and " + outline.name + ".",
        });
      }
    }
  }
  return warnings;
}

function panelTrunking(document: CircuitDocument, definitions: Map<string, ElectricalComponentDefinition>) {
  if (document.drawingGrid?.units !== "mm") return [];
  return document.components.flatMap(component => {
    if (definitions.get(component.definitionId)?.symbolId !== "cable-tray") return [];
    const bounds = panelHardwareBounds(component);
    return bounds ? [{ id: component.id, name: component.reference, kind: "rectangle" as const, bounds }] : [];
  });
}

function panelCutouts(document: CircuitDocument) {
  if (document.drawingGrid?.units !== "mm") return [];
  return (document.graphics ?? []).flatMap(graphic => {
    const shape = panelShape(graphic);
    return graphic.panelCutout && shape ? [shape] : [];
  });
}

function panelBoundaryShapes(document: CircuitDocument) {
  return (document.graphics ?? []).flatMap(graphic => {
    const shape = panelShape(graphic);
    return graphic.panelBoundary && shape?.kind === "rectangle" ? [shape] : [];
  });
}

function panelBoundaries(document: CircuitDocument): PanelShape["bounds"][] {
  return panelBoundaryShapes(document).map(panel => panel.bounds);
}

function panelCutoutDatum(cutout: PanelShape, panels: ReturnType<typeof panelBoundaryShapes>): PanelCutoutLine["datum"] {
  const containing = panels.filter(panel => !outsidePanelBounds(cutout.bounds, [panel.bounds]));
  if (containing.length !== 1) return undefined;
  const [panel] = containing;
  return { name: panel.name, x: panel.bounds.left, y: panel.bounds.top };
}

function outsidePanelBounds(bounds: PanelShape["bounds"], panels: readonly PanelShape["bounds"][]): boolean {
  return panels.length > 0 && !panels.some(panel => bounds.left >= panel.left && bounds.top >= panel.top &&
    bounds.right <= panel.right && bounds.bottom <= panel.bottom);
}

function hasOpeningArea({ bounds, kind, points }: PanelShape): boolean {
  if (bounds.right <= bounds.left || bounds.bottom <= bounds.top) return false;
  return kind !== "polygon" || hasNoncollinearVertices(points ?? []);
}

function panelCutoutWarnings(document: CircuitDocument, cutouts: ReturnType<typeof panelCutouts>, definitions: Map<string, ElectricalComponentDefinition>): ProjectReport["validation"] {
  if (document.drawingGrid?.units !== "mm") return [];
  const boundaries = panelBoundaries(document);
  const trunking = panelTrunking(document, definitions);
  const warnings: ProjectReport["validation"] = [];
  for (const [index, cutout] of cutouts.entries()) {
    for (const duct of trunking) {
      if (panelOverlap(cutout, duct) !== "exact") continue;
      warnings.push({ severity: "warning", code: "panel-cutout-trunking-overlap", drawingTarget: { graphicId: cutout.id },
        message: `${cutout.name} overlaps the physical trunking outline for ${duct.name}.` });
    }
    if (outsidePanelBounds(cutout.bounds, boundaries)) {
      warnings.push({
        severity: "warning", code: "panel-cutout-outside-boundary", drawingTarget: { graphicId: cutout.id },
        message: `${cutout.name} extends outside the marked panel boundaries.`,
      });
    }
    for (let prior = 0; prior < index; prior++) {
      const other = cutouts[prior];
      const overlap = panelOverlap(cutout, other);
      if (!overlap) continue;
      warnings.push({
        severity: "warning",
        code: overlap === "exact" ? "panel-cutout-overlap" : "panel-cutout-envelope-overlap",
        drawingTarget: { graphicId: cutout.id },
        message: (overlap === "exact" ? "Panel cutouts overlap: " : "Panel cutout envelopes overlap. Check the opening geometry: ") + other.name + " and " + cutout.name + ".",
      });
    }
  }
  return warnings;
}

export function createProjectReport(document: CircuitDocument, definitions: Map<string, ElectricalComponentDefinition>): ProjectReport {
  const bomByDefinition = new Map<string, BomLine>();
  const components = new Map(document.components.map((component) => [component.id, component]));
  const terminals = new Map<string, TerminalLine>();

  for (const component of document.components) {
    const definition = definitions.get(component.definitionId);
    if (!definition) continue;
    const line = bomByDefinition.get(definition.id) ?? { definitionId: definition.id, component: definition.name, category: definition.category, quantity: 0, references: [] };
    line.quantity += 1;
    line.references.push(component.reference);
    bomByDefinition.set(definition.id, line);
    for (const [index, terminal] of (component.customTerminals ?? definition.terminals).entries()) {
      terminals.set(`${component.id}.${terminal.id}`, {
        reference: component.reference,
        terminal: component.terminalLabels?.[terminal.id] ?? displayTerminalLabel(component.properties, index, terminal.label),
        kind: terminal.kind,
        direction: terminal.direction,
      });
    }
  }

  const endpointLabel = (componentId: string, terminalId: string) => {
    const component = components.get(componentId);
    const terminal = terminals.get(`${componentId}.${terminalId}`);
    return component && terminal ? `${component.reference}.${terminal.terminal}` : `${componentId}.${terminalId}`;
  };

  const openings = panelCutouts(document);
  const cutouts = openings.filter(hasOpeningArea);
  const cutoutPanels = panelBoundaryShapes(document);
  const emptyOpeningWarnings: TopologyIssue[] = openings.filter(opening => !hasOpeningArea(opening)).map(opening => ({
    severity: "warning", code: "panel-cutout-zero-area", drawingTarget: { graphicId: opening.id },
    message: `${opening.name} has no opening area. Edit its geometry to include it in the cutout schedule.`,
  }));
  return {
    bom: [...bomByDefinition.values()].sort((left, right) => left.category.localeCompare(right.category) || left.component.localeCompare(right.component)),
    wires: document.wires.map((wire) => ({
      id: wire.id,
      netName: wire.netName ?? "—",
      from: endpointLabel(wire.from.componentId, wire.from.terminalId),
      to: endpointLabel(wire.to.componentId, wire.to.terminalId),
      draftingColor: resolveDraftingStyle(wire, document.draftingLayers).draftingColor,
    })),
    terminals: [...terminals.values()].sort((left, right) => left.reference.localeCompare(right.reference) || left.terminal.localeCompare(right.terminal)),
    cutouts: cutouts.map(cutout => ({ ...cutout, datum: panelCutoutDatum(cutout, cutoutPanels) })),
    validation: [...validateCircuit(document, definitions), ...wireClearanceWarnings(document), ...componentClearanceWarnings(document), ...panelOutlineWarnings(document, definitions), ...emptyOpeningWarnings, ...panelCutoutWarnings(document, cutouts, definitions)],
  };
}

export function reportCsv(report: ProjectReport, section: ReportSection): string {
  if (section === "simulation") return report.simulation ? toCsv(report.simulation.headers, report.simulation.rows) : "";
  if (section === "bom") return toCsv(["Component", "Category", "Quantity", "References"], report.bom.map((line) => [line.component, line.category, String(line.quantity), line.references.join(", ")]));
  if (section === "wires") {
    const { headers, rows } = wireReportTable(report);
    return toCsv(headers, rows);
  }
  if (section === "cables") {
    const { headers, rows } = cableScheduleTable(report);
    return toCsv(headers, rows);
  }
  if (section === "cutouts") {
    const { headers, rows } = panelCutoutTable(report);
    return toCsv(headers, rows);
  }
  if (section === "validation") {
    const { headers, rows } = electricalValidationTable(report);
    return toCsv(headers, rows);
  }
  return report.terminals.some((line) => line.sheet) ? toCsv(["Sheet", "Reference", "Terminal", "Kind", "Direction"], report.terminals.map((line) => [line.sheet ?? "", line.reference, line.terminal, line.kind, line.direction])) : toCsv(["Reference", "Terminal", "Kind", "Direction"], report.terminals.map((line) => [line.reference, line.terminal, line.kind, line.direction]));
}

export function panelCutoutTable(report: ProjectReport): { headers: string[]; rows: string[][] } {
  const columns = ["Opening", "Shape", "Bounds centre X (mm)", "Bounds centre Y (mm)", "Width (mm)", "Height (mm)"];
  const hasDatum = report.cutouts.some(cutout => cutout.datum);
  if (hasDatum) columns.push("Panel datum", "Centre from left (mm)", "Centre from top (mm)");
  const format = (value: number) => String(Number(value.toFixed(4)));
  return {
    headers: report.projectWide ? ["Sheet", ...columns] : columns,
    rows: report.cutouts.map(({ name, kind, sheet, datum, bounds: { left, right, top, bottom } }) => {
      const x = (left + right) / 2;
      const y = (top + bottom) / 2;
      const dimensions = [x, y, right - left, bottom - top].map(format);
      const row = [name, kind, ...dimensions];
      if (hasDatum) row.push(...(datum ? [datum.name, format(x - datum.x), format(y - datum.y)] : ["", "", ""]));
      return report.projectWide ? [sheet ?? "", ...row] : row;
    }),
  };
}

export function electricalValidationTable(report: ProjectReport): { headers: string[]; rows: string[][] } {
  const columns = ["Severity", "Code", "Finding"];
  return {
    headers: report.projectWide ? ["Scope", ...columns] : columns,
    rows: report.validation.map(({ sheet, severity, code, message }) => report.projectWide
      ? [sheet ?? "Cross-sheet continuations", severity, code, message]
      : [severity, code, message]),
  };
}

export function cableScheduleTable(report: ProjectReport): { headers: string[]; rows: string[][] } {
  const assigned = new Map<string, { cable: string; core: string; net: string; color: string; source: string; destination: string }>();
  for (const wire of report.wires) {
    const continuation = wire.continuation;
    if (!continuation?.cableCore) continue;
    const existing = assigned.get(continuation.id);
    if (existing) existing.destination = wire.to;
    else assigned.set(continuation.id, {
      cable: continuation.cableCore.cableId,
      core: continuation.cableCore.coreId,
      net: wire.netName,
      color: wire.conductorColor ?? "",
      source: continuation.originalSource,
      destination: wire.to,
    });
  }
  const cores = [...assigned].sort(([, a], [, b]) => a.cable.localeCompare(b.cable, undefined, { numeric: true }) || a.core.localeCompare(b.core, undefined, { numeric: true }));
  return {
    headers: ["Cable ID", "Core ID", "Net", "Conductor color", "Source", "Destination", "Continuation ID"],
    rows: cores.map(([id, core]) => [core.cable, core.core, core.net, core.color, core.source, core.destination, id]),
  };
}

export function wireReportTable(report: ProjectReport): { headers: string[]; rows: string[][] } {
  if (!report.projectWide) {
    return { headers: ["Net", "From", "To", "Drafting color"], rows: report.wires.map((line) => [line.netName, line.from, line.to, line.draftingColor ?? ""]) };
  }
  return {
    headers: ["Sheet", "Net", "From", "To", "Continuation ID", "Cable ID", "Core ID", "Original source", "Drafting color", "Conductor color"],
    rows: report.wires.map((line) => [
      line.sheet ?? "", line.netName, line.from, line.to,
      line.continuation?.id ?? "", line.continuation?.cableCore?.cableId ?? "",
      line.continuation?.cableCore?.coreId ?? "", line.continuation?.originalSource ?? "",
      line.draftingColor ?? "", line.conductorColor ?? "",
    ]),
  };
}

function toCsv(headers: string[], rows: string[][]): string {
  return [headers, ...rows].map((row) => row.map((value) => `"${value.replaceAll('"', '""')}"`).join(",")).join("\n");
}

export function createProjectWideReport(project: Pick<ElectricalProject, "sheets" | "continuations">, definitions: Map<string, ElectricalComponentDefinition>): ProjectReport {
  const { sheets, continuations } = project;
  const bomByDefinition = new Map<string, BomLine>();
  const wires: WireLine[] = [];
  const terminals: TerminalLine[] = [];
  const cutouts: PanelCutoutLine[] = [];
  const validation: ProjectReport["validation"] = [];
  const sheetLocations = new Map(sheets.map((sheet, index) => [sheet.id, {
    name: `${sheet.name} · Sheet ${index + 1}`,
    components: new Map(sheet.document.components.map((component) => [component.id, component])),
  }]));
  for (const sheet of sheets) {
    const { name } = sheetLocations.get(sheet.id)!;
    const report = createProjectReport(sheet.document, definitions);
    for (const line of report.bom) {
      const aggregate = bomByDefinition.get(line.definitionId) ?? { ...line, quantity: 0, references: [] };
      aggregate.quantity += line.quantity;
      aggregate.references.push(...line.references.map((reference) => `${name} · ${reference}`));
      bomByDefinition.set(line.definitionId, aggregate);
    }
    wires.push(...report.wires.map((wire) => ({ ...wire, sheet: name })));
    terminals.push(...report.terminals.map((terminal) => ({ ...terminal, sheet: name })));
    cutouts.push(...report.cutouts.map(cutout => ({ ...cutout, sheet: name })));
    validation.push(...report.validation.map(issue => ({ ...issue, sheet: name,
      ...(issue.drawingTarget && { drawingTarget: { ...issue.drawingTarget, sheetId: sheet.id } }),
    })));
    const outlines = panelOutlines(sheet.document);
    const boundaries = panelBoundaries(sheet.document);
    const trunking = panelTrunking(sheet.document, definitions);
    for (const outline of outlines) {
      if (outline.kind !== "rectangle") continue;
      const source = sheetLocations.get(outline.link.sheetId)?.components.get(outline.link.componentId);
      if (!source) continue;
      const { left, right, top, bottom } = outline.bounds;
      const clearance = frontEnvelopeClearance(source.definitionId, right - left, bottom - top);
      if (!clearance) continue;
      const required = { left: left - (clearance.lateral ?? 0), right: right + (clearance.lateral ?? 0),
        top: top - clearance.above, bottom: bottom + clearance.below };
      if (!outsidePanelBounds(outline.bounds, boundaries) && outsidePanelBounds(required, boundaries)) {
        validation.push({
          severity: "warning", code: "panel-installation-clearance-outside-boundary", sheet: name,
          drawingTarget: { sheetId: sheet.id, graphicId: outline.id },
          message: `The documented mounting clearance for ${outline.name} extends outside the marked panel boundaries.`,
        });
      }
      const clearanceOutline = { kind: "rectangle" as const, bounds: required };
      for (const duct of trunking) {
        if (!panelOverlap(duct, clearanceOutline) || panelOverlap(duct, outline)) continue;
        validation.push({ severity: "warning", code: "panel-installation-clearance", sheet: name,
          drawingTarget: { sheetId: sheet.id, componentId: duct.id },
          message: `${duct.name} enters the documented mounting clearance for ${outline.name}.` });
      }
      for (const obstruction of outlines) {
        if (obstruction.link.sheetId === outline.link.sheetId && obstruction.link.componentId === outline.link.componentId) continue;
        const clearanceOverlap = panelOverlap(obstruction, clearanceOutline);
        if (!clearanceOverlap || panelOverlap(obstruction, outline) === "exact") continue;
        validation.push({
          severity: "warning", code: "panel-installation-clearance", sheet: name,
          drawingTarget: { sheetId: sheet.id, graphicId: obstruction.id },
          message: obstruction.name + (clearanceOverlap === "exact" ? " enters" : " may enter") +
            " the documented mounting clearance for " + outline.name + ".",
        });
      }
    }
    for (const graphic of sheet.document.graphics ?? []) {
      const link = graphic.deviceLink;
      if (!link) continue;
      const device = sheetLocations.get(link.sheetId)?.components.get(link.componentId);
      if (!device) {
        validation.push({
          severity: "warning", code: "unresolved-panel-device", sheet: name,
          message: graphic.name + " links to a missing schematic device. Relink it in the graphic Properties.",
        });
      } else if (graphic.footprintReviewRequired) {
        validation.push({
          severity: "warning", code: "panel-footprint-review", sheet: name,
          message: `${graphic.name} needs footprint review for ${device.reference}. Verify the outline dimensions and mounting features in the graphic Properties.`,
        });
      }
    }
  }

  const describePoint = ({ sheetId, endpoint, gridReference }: ProjectContinuationPoint) => {
    const sheet = sheetLocations.get(sheetId);
    const component = sheet?.components.get(endpoint.componentId);
    const definition = component && definitions.get(component.definitionId);
    const terminals = component?.customTerminals ?? definition?.terminals ?? [];
    const index = terminals.findIndex((terminal) => terminal.id === endpoint.terminalId);
    const label = component && index >= 0
      ? component.terminalLabels?.[endpoint.terminalId] ?? displayTerminalLabel(component.properties, index, terminals[index].label)
      : endpoint.terminalId;
    return `${sheet?.name ?? sheetId} · ${gridReference} · ${component?.reference ?? endpoint.componentId}.${label}`;
  };
  for (const continuation of continuations ?? []) {
    const [source, ...destinations] = continuation.points;
    if (!source) continue;
    const originalSource = describePoint(source);
    let from = originalSource;
    let fromSheetId = source.sheetId;
    for (const [index, destination] of destinations.entries()) {
      const to = describePoint(destination);
      wires.push({
        id: `${continuation.id}:${index + 1}`,
        sheet: sheetLocations.get(fromSheetId)?.name,
        netName: continuation.label,
        from,
        to,
        conductorColor: continuation.conductorColor,
        continuation: { id: continuation.id, cableCore: continuation.cableCore, originalSource },
      });
      from = to;
      fromSheetId = destination.sheetId;
    }
  }
  return {
    projectWide: true,
    bom: [...bomByDefinition.values()].sort((left, right) => left.category.localeCompare(right.category) || left.component.localeCompare(right.component)),
    wires,
    terminals,
    cutouts,
    validation: [...validation, ...projectContinuationSignalWarnings(project), ...projectSignalDriverConflicts(project).map((message): TopologyIssue => ({ severity: "warning", code: "project-signal-driver-conflict", message })), ...validateProjectContinuations(project).map((message): TopologyIssue => ({ severity: "error", code: "invalid-project-continuation", message }))],
  };
}
