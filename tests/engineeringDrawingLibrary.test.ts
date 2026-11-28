import { readdirSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { engineeringDrawings } from "../src/projects/engineeringDrawings";
import { parseProjectJson } from "../src/projects/projectSerialization";

it("lists every published native drawing exactly once and loads the matching project", () => {
  const directory = new URL("../public/examples/", import.meta.url);
  const files = readdirSync(directory).filter(name => name.endsWith(".json")).sort();
  expect(engineeringDrawings.map(({ id }) => id + ".json").sort()).toEqual(files);
  for (const { id } of engineeringDrawings) {
    const drawing = parseProjectJson(readFileSync(new URL(id + ".json", directory), "utf8"));
    expect(drawing.id).toBe(id);
  }
});

it("preserves the nominal radial slots and their motor links in the Bodine drawing", () => {
  const drawing = parseProjectJson(readFileSync(new URL("../public/examples/bodine-0044-mounting-face.json", import.meta.url), "utf8"));
  const [mounting, schematic] = drawing.sheets;
  expect(mounting.document.drawingGrid?.units).toBe("mm");
  const slots = mounting.document.graphics!.filter(({ id }) => id.startsWith("slot-"));
  expect(slots).toHaveLength(4);
  for (const [index, slot] of slots.entries()) {
    const angle = (2 * index + 1) * Math.PI / 4;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const radial = slot.points!.map(({ x, y }) => (x - 550) * cos + (y - 365) * sin);
    const tangent = slot.points!.map(({ x, y }) => -(x - 550) * sin + (y - 365) * cos);
    expect(Math.max(...radial) - Math.min(...radial)).toBeCloseTo(6.2103, 5);
    expect(Math.max(...tangent) - Math.min(...tangent)).toBeCloseTo(4.5974, 5);
    expect(Math.max(...radial) + Math.min(...radial)).toBeCloseTo(70.22592, 5);
    expect(slot.deviceLink).toEqual({ sheetId: schematic.id, componentId: schematic.document.components[0].id });
  }
});
