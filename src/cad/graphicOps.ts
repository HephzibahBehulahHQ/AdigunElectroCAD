import type { SchematicGraphic, SchematicGraphicPoint } from "../types/electrical";
import { graphicPathBounds, polygonHasArea } from "./graphicPath";

export function setSchematicGraphicProfile(graphic: SchematicGraphic, points: SchematicGraphicPoint[], kind = graphic.kind): SchematicGraphic {
  const current = graphic.points;
  if (kind === graphic.kind && current?.length === points.length && current.every(({ x, y }, index) =>
    Math.abs(x - points[index].x) < 1e-8 && Math.abs(y - points[index].y) < 1e-8)) return graphic;
  return { ...graphic, kind, points, ...graphicPathBounds(points), ...(graphic.deviceLink && { footprintReviewRequired: true }) };
}

export function setSchematicGraphicBounds(graphic: SchematicGraphic, bounds: Pick<SchematicGraphic, "x1" | "y1" | "x2" | "y2">, minimumSpan = 4): SchematicGraphic | null {
  if (!Object.values(bounds).every(Number.isFinite)) return null;
  const { x1, y1, x2, y2 } = bounds;
  const span = graphic.kind === "line" ? Math.hypot(x2 - x1, y2 - y1) : Math.min(Math.abs(x2 - x1), Math.abs(y2 - y1));
  if (span < minimumSpan - 1e-8) return null;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const originalDx = graphic.x2 - graphic.x1;
  const originalDy = graphic.y2 - graphic.y1;
  const dimensionsChanged = Math.abs(Math.abs(dx) - Math.abs(originalDx)) > 1e-8 ||
    Math.abs(Math.abs(dy) - Math.abs(originalDy)) > 1e-8;
  const reflectedLine = graphic.kind === "line" && dx * dy * originalDx * originalDy < 0;
  const next = { ...graphic, ...bounds, ...(graphic.deviceLink && (dimensionsChanged || reflectedLine) && { footprintReviewRequired: true }) };
  if (!graphic.points) return next;
  if (graphic.kind !== "polygon" || x1 >= x2 || y1 >= y2) return null;
  const original = graphicPathBounds(graphic.points);
  const points = graphic.points.map(({ x, y }) => ({
    x: x1 + (x - original.x1) / (original.x2 - original.x1) * (x2 - x1),
    y: y1 + (y - original.y1) / (original.y2 - original.y1) * (y2 - y1),
  }));
  if (!points.every(({ x, y }) => Number.isFinite(x) && Number.isFinite(y)) || !polygonHasArea(points)) return null;
  return { ...next, points };
}

export function duplicateSchematicGraphic(graphic: SchematicGraphic, id: string, offset = 20): SchematicGraphic {
  return {
    ...graphic,
    id,
    name: `${graphic.name} copy`.slice(0, 80),
    x1: graphic.x1 + offset,
    y1: graphic.y1 + offset,
    x2: graphic.x2 + offset,
    y2: graphic.y2 + offset,
    ...(graphic.points ? { points: graphic.points.map((point) => ({ x: point.x + offset, y: point.y + offset })) } : {}),
  };
}

export function circularMountingMarks(outline: SchematicGraphic, pitchDiameter: number, nominalDiameter: number, count: number, thread: string): SchematicGraphic[] {
  const centreX = (outline.x1 + outline.x2) / 2;
  const centreY = (outline.y1 + outline.y2) / 2;
  const radius = nominalDiameter / 2;
  return Array.from({ length: count }, (_, index) => {
    const angle = index * 2 * Math.PI / count;
    const x = centreX + Math.sin(angle) * pitchDiameter / 2;
    const y = centreY - Math.cos(angle) * pitchDiameter / 2;
    return {
      id: `graphic-${crypto.randomUUID()}`,
      name: `${thread} thread ${index + 1} (nominal)`,
      kind: "ellipse",
      labelHidden: true,
      x1: x - radius, y1: y - radius, x2: x + radius, y2: y + radius,
      color: outline.color, fillColor: null, strokeWidth: 1,
    };
  });
}


export type GraphicStackOrder = "backward" | "forward" | "back" | "front";
export type GraphicStackCapabilities = Record<GraphicStackOrder, boolean>;

export function canReorderSchematicGraphics(graphics: readonly { id: string }[], ids: string | string[]): GraphicStackCapabilities {
  const selected = new Set(typeof ids === "string" ? [ids] : ids);
  const flags = graphics.map((graphic) => selected.has(graphic.id));
  const hasSelection = flags.some(Boolean);
  return {
    back: hasSelection && flags.some((flag, index) => flag && flags.slice(0, index).some((previous) => !previous)),
    front: hasSelection && flags.some((flag, index) => flag && flags.slice(index + 1).some((following) => !following)),
    backward: flags.some((flag, index) => index > 0 && flag && !flags[index - 1]),
    forward: flags.some((flag, index) => index < flags.length - 1 && flag && !flags[index + 1]),
  };
}

export function reorderSchematicGraphic<T extends { id: string }>(graphics: T[], ids: string | string[], order: GraphicStackOrder): T[] {
  const selected = new Set(typeof ids === "string" ? [ids] : ids);
  const flags = graphics.map((graphic) => selected.has(graphic.id));
  const capabilities = canReorderSchematicGraphics(graphics, ids);
  if (!capabilities[order]) return graphics;
  if (order === "back") return [...graphics.filter((_, index) => flags[index]), ...graphics.filter((_, index) => !flags[index])];
  if (order === "front") return [...graphics.filter((_, index) => !flags[index]), ...graphics.filter((_, index) => flags[index])];
  const next = [...graphics];
  if (order === "forward") {
    for (let index = next.length - 2; index >= 0; index--) {
      if (selected.has(next[index].id) && !selected.has(next[index + 1].id)) [next[index], next[index + 1]] = [next[index + 1], next[index]];
    }
  } else {
    for (let index = 1; index < next.length; index++) {
      if (selected.has(next[index].id) && !selected.has(next[index - 1].id)) [next[index], next[index - 1]] = [next[index - 1], next[index]];
    }
  }
  return next;
}
