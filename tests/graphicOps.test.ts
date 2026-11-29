import { describe, expect, it } from "vitest";
import { canReorderSchematicGraphics, duplicateSchematicGraphic, reorderSchematicGraphic, setSchematicGraphicBounds } from "../src/cad/graphicOps";
import type { SchematicGraphic } from "../src/types/electrical";

const pathGraphic: SchematicGraphic = {
  id: "path-1", name: "Route", kind: "polyline", x1: 100, y1: 100, x2: 200, y2: 200,
  points: [{ x: 100, y: 100 }, { x: 100, y: 200 }, { x: 200, y: 200 }],
  color: "#1565c0", strokeWidth: 2,
};

describe("drafting graphic duplication", () => {
  it("copies paths with a new id, a copy name, and independent shifted vertices", () => {
    const duplicate = duplicateSchematicGraphic(pathGraphic, "path-2");
    expect(duplicate).toEqual({ ...pathGraphic, id: "path-2", name: "Route copy", x1: 120, y1: 120, x2: 220, y2: 220, points: [{ x: 120, y: 120 }, { x: 120, y: 220 }, { x: 220, y: 220 }] });
    expect(duplicate.points).not.toBe(pathGraphic.points);
  });

  it("keeps the duplication offset when crossing the old frame", () => {
    const graphic: SchematicGraphic = { id: "box", name: "Box", kind: "rectangle", x1: 1080, y1: 760, x2: 1100, y2: 780, color: "#19324f", fillColor: null, strokeWidth: 2 };
    const duplicate = duplicateSchematicGraphic(graphic, "box-copy");
    expect([duplicate.x1, duplicate.y1, duplicate.x2, duplicate.y2]).toEqual([1100, 780, 1120, 800]);
  });
});

const rectangle: SchematicGraphic = { id: "r1", name: "Panel", kind: "rectangle", x1: 100, y1: 120, x2: 300, y2: 240, color: "#1565c0", strokeWidth: 2 };

it("edits exact graphic coordinates while preserving its drafting properties", () => {
  expect(setSchematicGraphicBounds(rectangle, { x1: 80, y1: 90, x2: 360, y2: 270 })).toEqual({ ...rectangle, x1: 80, y1: 90, x2: 360, y2: 270 });
});

it("accepts signed graphic coordinates and rejects spans too small to draw", () => {
  expect(setSchematicGraphicBounds(rectangle, { x1: -1, y1: 90, x2: 360, y2: 270 })).toMatchObject({ x1: -1 });
  expect(setSchematicGraphicBounds(rectangle, { x1: 80, y1: 90, x2: 82, y2: 270 })).toBeNull();
});

it("requires review after resizing a linked outline but allows translation", () => {
  const linked = { ...rectangle, deviceLink: { sheetId: "control", componentId: "contactor" } };
  expect(setSchematicGraphicBounds(linked, { x1: 110, y1: 130, x2: 310, y2: 250 })).not.toHaveProperty("footprintReviewRequired");
  expect(setSchematicGraphicBounds(linked, { x1: 110, y1: 130, x2: 320, y2: 250 })).toMatchObject({
    deviceLink: linked.deviceLink, footprintReviewRequired: true,
  });
});

it("resizes a linked polygon proportionally on each axis and rejects a collapsed profile", () => {
  const polygon: SchematicGraphic = { ...pathGraphic, kind: "polygon", deviceLink: { sheetId: "source", componentId: "encoder" } };
  const bounds = { x1: 40, y1: 50, x2: 240, y2: 100 };
  expect(setSchematicGraphicBounds(polygon, bounds, 0.1)).toEqual({ ...polygon, ...bounds, footprintReviewRequired: true,
    points: [{ x: 40, y: 50 }, { x: 40, y: 100 }, { x: 240, y: 100 }] });
  expect(setSchematicGraphicBounds(polygon, { x1: 0, y1: 0, x2: 0.5, y2: 0.5 }, 0.1)).toBeNull();
});

it("requires review when a linked diagonal changes slope with the same extents", () => {
  const line: SchematicGraphic = { ...rectangle, kind: "line", deviceLink: { sheetId: "source", componentId: "enclosure" } };
  expect(setSchematicGraphicBounds(line, { x1: 100, y1: 240, x2: 300, y2: 120 })).toMatchObject({ footprintReviewRequired: true });
  expect(setSchematicGraphicBounds(line, { x1: 300, y1: 240, x2: 100, y2: 120 }))
    .toEqual({ ...line, x1: 300, y1: 240, x2: 100, y2: 120 });
});

it("keeps polyline geometry on the vertex editor", () => {
  const path = { ...rectangle, kind: "polyline" as const, points: [{ x: 100, y: 120 }, { x: 300, y: 240 }] };
  expect(setSchematicGraphicBounds(path, { x1: 80, y1: 90, x2: 360, y2: 270 })).toBeNull();
});


describe("drafting graphic stack order", () => {
  it("raises or lowers one graphic without mutating the project array", () => {
    const graphics = [rectangle, pathGraphic, { ...rectangle, id: "front" }];
    const raised = reorderSchematicGraphic(graphics, "r1", "forward");
    expect(raised.map((graphic) => graphic.id)).toEqual(["path-1", "r1", "front"]);
    expect(graphics.map((graphic) => graphic.id)).toEqual(["r1", "path-1", "front"]);
    expect(reorderSchematicGraphic(raised, "r1", "backward").map((graphic) => graphic.id)).toEqual(["r1", "path-1", "front"]);
  });

  it("sends a graphic to either end and leaves boundary or missing selections unchanged", () => {
    const graphics = [rectangle, pathGraphic, { ...rectangle, id: "front" }];
    expect(reorderSchematicGraphic(graphics, "r1", "front").map((graphic) => graphic.id)).toEqual(["path-1", "front", "r1"]);
    expect(reorderSchematicGraphic(graphics, "front", "back").map((graphic) => graphic.id)).toEqual(["front", "r1", "path-1"]);
    expect(reorderSchematicGraphic(graphics, "r1", "back")).toBe(graphics);
    expect(reorderSchematicGraphic(graphics, "missing", "front")).toBe(graphics);
  });
});


describe("grouped drafting graphic stack order", () => {
  it("moves a selected composition together while preserving its internal order", () => {
    const graphics = [rectangle, pathGraphic, { ...rectangle, id: "ellipse" }, { ...rectangle, id: "front" }];
    const ids = ["r1", "ellipse"];
    expect(reorderSchematicGraphic(graphics, ids, "forward").map((graphic) => graphic.id)).toEqual(["path-1", "r1", "front", "ellipse"]);
    expect(reorderSchematicGraphic(graphics, ids, "back").map((graphic) => graphic.id)).toEqual(["r1", "ellipse", "path-1", "front"]);
    expect(graphics.map((graphic) => graphic.id)).toEqual(["r1", "path-1", "ellipse", "front"]);
  });

  it("reports available directions for grouped selections and keeps edge actions unchanged", () => {
    const graphics = [rectangle, pathGraphic, { ...rectangle, id: "front" }];
    expect(canReorderSchematicGraphics(graphics, ["r1", "path-1"])).toEqual({ back: false, front: true, backward: false, forward: true });
    expect(canReorderSchematicGraphics(graphics, ["r1", "missing"]).front).toBe(true);
    expect(reorderSchematicGraphic(graphics, ["r1", "path-1"], "back")).toBe(graphics);
  });
});
