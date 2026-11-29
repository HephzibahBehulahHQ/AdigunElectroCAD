import { componentLabelOffsets, instanceFootprint, panelMeterBodyRadius } from "./componentGeometry";
import { catalogById } from "../catalog/dolCatalog";
import { snapDrawingCoordinate } from "./drawingGrid";
import { orthogonalWireVertices, wireBranchRoute } from "./wirePath";
import { endpointKey, type TerminalAnchor } from "./terminalAnchors";
import type { ComponentInstance, SchematicGraphicPoint, Wire } from "../types/electrical";

type Bounds = ReturnType<typeof instanceFootprint>;
type Obstacle = Bounds & { componentId: string; endpointBody?: Bounds; endpointLabels?: Bounds[] };

export function wireRouteObstacles(components: readonly ComponentInstance[], millimetres = false): Obstacle[] {
  return components.map((component) => {
    const obstacle: Obstacle = { ...instanceFootprint(component, millimetres), componentId: component.id };
    if (!millimetres) {
      const size = component.size ?? 1;
      const offsets = componentLabelOffsets(component.rotation, component.definitionId, size, component.schematicLayout);
      const kind = String(component.properties.indication || catalogById.get(component.definitionId)?.referencePrefix || "?");
      const caption = component.displayName?.trim() ? `${component.displayName.trim()} · ${kind}` : kind;
      obstacle.endpointLabels = [
        { offset: offsets.reference, halfWidth: component.reference.length > 6 ? 39 : component.reference.length * 5, height: 16 },
        { offset: offsets.kind, halfWidth: caption.length > 12 ? 39 : caption.length * 4, height: 14 },
      ].map(({ offset, halfWidth, height }) => ({ left: component.x - halfWidth * size, right: component.x + halfWidth * size,
        top: component.y + (offset - height) * size, bottom: component.y + (offset + 3) * size }));
    }
    if (component.definitionId === "generic.iec.panel-meter" && !component.customSymbolGraphics?.length) {
      const radius = panelMeterBodyRadius * (component.size ?? 1);
      const { x, y } = component;
      obstacle.endpointBody = { left: x - radius, right: x + radius, top: y - radius, bottom: y + radius };
    }
    return obstacle;
  });
}

function obstaclesForEndpoints(from: TerminalAnchor, to: TerminalAnchor, obstacles: readonly Obstacle[]): Obstacle[] {
  return obstacles.flatMap((obstacle) => {
    if (obstacle.componentId !== from.endpoint.componentId && obstacle.componentId !== to.endpoint.componentId) return [obstacle];
    return obstacle.endpointBody ? [{ ...obstacle.endpointBody, componentId: obstacle.componentId }] : [];
  });
}

function segmentIsClear(start: SchematicGraphicPoint, end: SchematicGraphicPoint, obstacles: readonly Bounds[]): boolean {
  return obstacles.every(({ left, right, top, bottom }) =>
    Math.max(start.x, end.x) < left || Math.min(start.x, end.x) > right ||
    Math.max(start.y, end.y) < top || Math.min(start.y, end.y) > bottom);
}

function routeIsClear(vertices: readonly SchematicGraphicPoint[], obstacles: readonly Bounds[]): boolean {
  return vertices.slice(1).every((end, index) => segmentIsClear(vertices[index], end, obstacles));
}

function searchCorridorGrid(from: SchematicGraphicPoint, to: SchematicGraphicPoint, xs: number[], ys: number[], obstacles: readonly Bounds[]): SchematicGraphicPoint[] | null {
  const columns = [...new Set([...xs, from.x, to.x])].sort((a, b) => a - b);
  const rows = [...new Set([...ys, from.y, to.y])].sort((a, b) => a - b);
  const width = columns.length;
  const node = (point: SchematicGraphicPoint) => rows.indexOf(point.y) * width + columns.indexOf(point.x);
  const pointAt = (id: number) => ({ x: columns[id % width], y: rows[Math.floor(id / width)] });
  const start = node(from), target = node(to);
  const parents = new Map([[start, start]]);
  const queue = [start];
  for (let index = 0; index < queue.length; index++) {
    const current = queue[index];
    if (current === target) {
      const path = [pointAt(target)];
      for (let id = target; id !== start;) {
        id = parents.get(id)!;
        path.push(pointAt(id));
      }
      path.reverse();
      return path.slice(1, -1).filter((point, index) => {
        const before = path[index], after = path[index + 2];
        return (before.x !== point.x || point.x !== after.x) &&
          (before.y !== point.y || point.y !== after.y);
      });
    }
    const row = Math.floor(current / width), column = current % width;
    for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
      const nextColumn = column + dx, nextRow = row + dy;
      if (nextColumn < 0 || nextColumn >= width || nextRow < 0 || nextRow >= rows.length) continue;
      const next = nextRow * width + nextColumn;
      if (parents.has(next) || !segmentIsClear(pointAt(current), pointAt(next), obstacles)) continue;
      parents.set(next, current);
      queue.push(next);
    }
  }
  return null;
}

export function wireRouteObstructions(from: TerminalAnchor, to: TerminalAnchor, bends: readonly SchematicGraphicPoint[], obstacles: readonly Obstacle[]): string[] {
  const vertices = orthogonalWireVertices(from, to, bends, from.vertical, to.vertical);
  return obstaclesForEndpoints(from, to, obstacles).filter((obstacle) => !routeIsClear(vertices, [obstacle]))
    .map(({ componentId }) => componentId);
}

/** Preserve the standard center route when clear. Search nearby orthogonal corridors when it is blocked. */
export function findAutomaticWireBends(from: TerminalAnchor, to: TerminalAnchor, obstacles: readonly Obstacle[], endpointLabels: readonly Bounds[] = []): SchematicGraphicPoint[] | null {
  const otherSymbols = [...obstaclesForEndpoints(from, to, obstacles), ...endpointLabels];
  const vertices = (bends: SchematicGraphicPoint[]) => orthogonalWireVertices(from, to, bends, from.vertical, to.vertical);
  if (routeIsClear(vertices([]), otherSymbols)) return [];
  const candidates: SchematicGraphicPoint[][] = [];
  const corridors = (coordinates: number[], minimum: number, maximum: number, center: number) =>
    [...new Set(coordinates)].filter((value) => value >= minimum && value <= maximum)
      .sort((left, right) => Math.abs(left - center) - Math.abs(right - center) || left - right).slice(0, 20);
  const xs = corridors([8, 1092, ...otherSymbols.flatMap(({ left, right }) => [left - 6, right + 6])], 8, 1092, (from.x + to.x) / 2);
  const ys = corridors([88, 772, ...otherSymbols.flatMap(({ top, bottom }) => [top - 6, bottom + 6])], 8, 772, (from.y + to.y) / 2);
  for (const x of xs) candidates.push([{ x, y: from.y }, { x, y: to.y }]);
  for (const y of ys) candidates.push([{ x: from.x, y }, { x: to.x, y }]);
  let best: SchematicGraphicPoint[] = [];
  let bestCost = Infinity;
  for (const candidate of candidates) {
    const route = vertices(candidate);
    if (!routeIsClear(route, otherSymbols)) continue;
    const length = route.slice(1).reduce((sum, point, index) => sum + Math.abs(point.x - route[index].x) + Math.abs(point.y - route[index].y), 0);
    const cost = length + route.length * 4;
    if (cost < bestCost) { best = candidate; bestCost = cost; }
  }
  return best.length ? best : searchCorridorGrid(from, to, xs, ys, otherSymbols);
}

/** Prefer the terminal lead axes for new wires, without changing stored automatic routes. */
export function alternateWireBends(from: SchematicGraphicPoint, to: SchematicGraphicPoint, fromVertical = false, snapSpacing: number | null = null): SchematicGraphicPoint[] {
  if (from.x === to.x || from.y === to.y) return [];
  const corner = fromVertical ? { x: to.x, y: from.y } : { x: from.x, y: to.y };
  return [snapSpacing === null ? corner : { x: snapDrawingCoordinate(corner.x, snapSpacing), y: snapDrawingCoordinate(corner.y, snapSpacing) }];
}

export function newWireRoute(from: TerminalAnchor, to: TerminalAnchor, obstacles: readonly Obstacle[], alternate = false, snapSpacing: number | null = null): { points: SchematicGraphicPoint[]; storedPoints: SchematicGraphicPoint[] } | null {
  const endpointLabels = obstacles.flatMap(obstacle => obstacle.componentId === from.endpoint.componentId || obstacle.componentId === to.endpoint.componentId ? obstacle.endpointLabels ?? [] : []);
  const clear = (bends: SchematicGraphicPoint[]) => !wireRouteObstructions(from, to, bends, obstacles).length &&
    routeIsClear(orthogonalWireVertices(from, to, bends, from.vertical, to.vertical), endpointLabels);
  if (alternate) {
    const bends = alternateWireBends(from, to, from.vertical, snapSpacing);
    if (bends.length && clear(bends)) return { points: bends, storedPoints: bends };
  }
  if (snapSpacing && Boolean(from.vertical) === Boolean(to.vertical) && from.x !== to.x && from.y !== to.y) {
    const a = from.vertical ? from.y : from.x;
    const b = from.vertical ? to.y : to.x;
    const middle = snapDrawingCoordinate((a + b) / 2, snapSpacing);
    for (const offset of [0, -1, 1, -2, 2]) {
      const trunk = middle + offset * snapSpacing;
      if (trunk <= Math.min(a, b) || trunk >= Math.max(a, b)) continue;
      const bends = from.vertical
        ? [{ x: from.x, y: trunk }, { x: to.x, y: trunk }]
        : [{ x: trunk, y: from.y }, { x: trunk, y: to.y }];
      if (clear(bends)) return { points: bends, storedPoints: bends };
    }
  }
  if ((from.vertical || to.vertical) && from.x !== to.x && from.y !== to.y) {
    const middle = (from.y + to.y) / 2;
    const bends = from.vertical && to.vertical
      ? [{ x: from.x, y: middle }, { x: to.x, y: middle }]
      : [from.vertical ? { x: from.x, y: to.y } : { x: to.x, y: from.y }];
    if (snapSpacing !== null) {
      const snapped = bends.map(({ x, y }) => ({ x: snapDrawingCoordinate(x, snapSpacing), y: snapDrawingCoordinate(y, snapSpacing) }));
      if (clear(snapped)) return { points: snapped, storedPoints: snapped };
    }
    if (clear(bends)) return { points: bends, storedPoints: bends };
  }
  const aroundLabels = endpointLabels.length ? findAutomaticWireBends(from, to, obstacles, endpointLabels) : null;
  const points = aroundLabels && clear(aroundLabels) ? aroundLabels : findAutomaticWireBends(from, to, obstacles);
  return points === null ? null : { points, storedPoints: [] };
}

export function findSavedAutomaticWireBends(from: TerminalAnchor, to: TerminalAnchor, obstacles: readonly Obstacle[], autoRouteGrid?: number): SchematicGraphicPoint[] | null {
  if (autoRouteGrid !== undefined) return newWireRoute(from, to, obstacles, false, autoRouteGrid)?.points ?? null;
  return findAutomaticWireBends(from, to, obstacles);
}

/** Keep previously saved wires visible if the geometry no longer permits an automatic route. */
export function automaticWireBends(from: TerminalAnchor, to: TerminalAnchor, obstacles: readonly Obstacle[], autoRouteGrid?: number): SchematicGraphicPoint[] {
  return findSavedAutomaticWireBends(from, to, obstacles, autoRouteGrid) ?? [];
}

/** Preserve the parent prefix and route only the outgoing leg from its junction. */
function automaticBranchWireRoute(
  from: TerminalAnchor,
  to: TerminalAnchor,
  junction: { point: SchematicGraphicPoint; points: SchematicGraphicPoint[] },
  obstacles: readonly Obstacle[],
): BranchWireRoute {
  const tap = { ...junction.point, endpoint: from.endpoint };
  const bends = findAutomaticWireBends(tap, to, obstacles);
  const leg = orthogonalWireVertices(tap, to, bends ?? [], false, to.vertical);
  return {
    point: junction.point,
    points: [...junction.points, ...leg.slice(1, -1)],
    blockedBy: bends === null ? wireRouteObstructions(tap, to, [], obstacles) : [],
  };
}
interface BranchWireRoute {
  point: SchematicGraphicPoint;
  points: SchematicGraphicPoint[];
  blockedBy: string[];
}

export function resolveBranchWireRoute(
  wire: Wire,
  wires: readonly Wire[],
  anchors: ReadonlyMap<string, TerminalAnchor>,
  obstacles: readonly Obstacle[],
  routePoints: (wire: Wire) => readonly SchematicGraphicPoint[],
  seen = new Set<string>(),
): BranchWireRoute | null {
  if (!wire.branchOfWireId || !wire.branchSource || wire.branchPosition === undefined || seen.has(wire.id)) return null;
  const parent = wires.find(({ id }) => id === wire.branchOfWireId);
  if (!parent) return null;
  const from = anchors.get(endpointKey(parent.from));
  const to = anchors.get(endpointKey(parent.to));
  const source = anchors.get(endpointKey(wire.from));
  const target = anchors.get(endpointKey(wire.to));
  if (!from || !to || !source || !target) return null;
  const parentBranch = resolveBranchWireRoute(parent, wires, anchors, obstacles, routePoints, new Set([...seen, wire.id]));
  const junction = wireBranchRoute(from, to, parentBranch?.points ?? routePoints(parent), from.vertical ?? false, to.vertical ?? false, wire.branchSource, wire.branchPosition);
  if (!junction) return null;
  if (!wire.points.length) return automaticBranchWireRoute(source, target, junction, obstacles);
  // Manual bends are stored in the order entered, from the terminal to the tap.
  const tap = { ...junction.point, endpoint: source.endpoint };
  const leg = orthogonalWireVertices(target, tap, wire.points, target.vertical, false);
  return {
    point: junction.point,
    points: [...junction.points, ...leg.slice(1, -1).reverse()],
    blockedBy: obstaclesForEndpoints(source, target, obstacles)
      .filter(obstacle => !routeIsClear(leg, [obstacle])).map(({ componentId }) => componentId),
  };
}
