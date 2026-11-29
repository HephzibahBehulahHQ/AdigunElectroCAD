import { readdirSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { engineeringDrawings } from "../src/projects/engineeringDrawings";
import { encodeProject, parseProjectJson } from "../src/projects/projectSerialization";
import { catalogById } from "../src/catalog/dolCatalog";
import { executeCircuitModels } from "../src/simulation/circuitModels";
import { createProjectWideReport } from "../src/reports/projectReport";

it("lists every published native drawing exactly once and loads the matching project", () => {
  const directory = new URL("../public/examples/", import.meta.url);
  const files = readdirSync(directory).filter(name => name.endsWith(".json")).sort();
  expect(engineeringDrawings.map(({ id }) => id + ".json").sort()).toEqual(files);
  for (const { id } of engineeringDrawings) {
    const drawing = parseProjectJson(readFileSync(new URL(id + ".json", directory), "utf8"));
    expect(drawing.id).toBe(id);
    const reopened = parseProjectJson(JSON.stringify(encodeProject(drawing)));
    expect(reopened, id).toEqual(drawing);
    const unresolved = createProjectWideReport(reopened, catalogById).validation.filter(issue => issue.code === "unresolved-panel-device");
    expect(unresolved, id).toEqual([]);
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

it("preserves the Bodine side envelope dimensions and schematic link", () => {
  const drawing = parseProjectJson(readFileSync(new URL("../public/examples/bodine-0044-mounting-face.json", import.meta.url), "utf8"));
  const [mounting, schematic] = drawing.sheets;
  const side = mounting.document.graphics?.find(({ id }) => id === "side-envelope");
  expect(side?.deviceLink).toEqual({ sheetId: schematic.id, componentId: schematic.document.components[0].id });
  const [back, face, pilotStart, pilotEnd, shaftStart, shaftTip] = side!.points!;
  expect(face.x - back.x).toBeCloseTo(117.348, 5);
  expect(2 * (365 - back.y)).toBeCloseTo(61.468, 5);
  expect(pilotEnd.x - pilotStart.x).toBeCloseTo(3.175, 5);
  expect(2 * (365 - shaftStart.y)).toBeCloseTo(7.9248, 5);
  expect(shaftTip.x - face.x).toBeCloseTo(23.876, 5);
});

it("drives the Omron example coil only through the saved detection wire", () => {
  const drawing = parseProjectJson(readFileSync(new URL("../public/examples/omron-e2e-detection.json", import.meta.url), "utf8"));
  const { document } = drawing.sheets[0];
  const sensor = document.components.find(({ reference }) => reference === "B1")!;
  const coilOutput = () => executeCircuitModels(document, catalogById).find(({ reference }) => reference === "Q1")?.output.value;
  expect(coilOutput()).toBe("OFF");
  sensor.properties.detected = true;
  expect(coilOutput()).toBe("ON");
  const [wire] = document.wires;
  document.wires = [];
  expect(coilOutput()).toBe("OFF");
  document.wires = [wire];
  expect(coilOutput()).toBe("ON");
  sensor.properties.detected = false;
  expect(coilOutput()).toBe("OFF");
});

it("keeps the Omron mounting dimensions and device links in the published drawing", () => {
  const drawing = parseProjectJson(readFileSync(new URL("../public/examples/omron-e2e-detection.json", import.meta.url), "utf8"));
  const [schematic, mounting] = drawing.sheets;
  const sensor = schematic.document.components.find(({ reference }) => reference === "B1")!;
  expect(mounting.document.drawingGrid?.units).toBe("mm");
  expect(mounting.document.graphics?.map(({ id, kind, x1, x2, y1, y2, deviceLink }) => ({
    id, kind, width: x2 - x1, height: y2 - y1, deviceLink,
  }))).toEqual([
    { id: "sensor-side", kind: "rectangle", width: 48, height: 12, deviceLink: { sheetId: schematic.id, componentId: sensor.id } },
    { id: "sensor-face", kind: "ellipse", width: 12, height: 12, deviceLink: { sheetId: schematic.id, componentId: sensor.id } },
  ]);
});
