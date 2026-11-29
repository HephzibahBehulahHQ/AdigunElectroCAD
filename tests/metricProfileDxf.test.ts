import { expect, it } from "vitest";
import { exportMetricProfileDxf, metricSheetProfiles } from "../src/projects/metricProfileDxf";
import { readFileSync } from "node:fs";
import { parseProjectJson } from "../src/projects/projectSerialization";
import type { SchematicGraphic } from "../src/types/electrical";

it("exports millimetre profiles with native curves, CAD Y coordinates and distinct cutout layers", () => {
  const base = { name: "Machining profile", x1: 0, y1: 2, x2: 8, y2: 10, color: "#000000", fillColor: null, strokeWidth: 1 };
  const graphics: SchematicGraphic[] = [
    { ...base, id: "panel", kind: "rectangle", panelBoundary: true },
    { ...base, id: "bore", kind: "ellipse", panelCutout: true },
    { ...base, id: "oval", kind: "ellipse", y2: 18 },
    { ...base, id: "line", kind: "line" },
    { ...base, id: "path", kind: "polyline", points: [{ x: 0, y: 2 }, { x: 8, y: 10 }] },
    { ...base, id: "cut", kind: "polygon", panelCutout: true, points: [{ x: 0, y: 2 }, { x: 8, y: 2 }, { x: 8, y: 10 }] },
  ];
  const output = exportMetricProfileDxf(graphics).replaceAll("\r\n", "\n");
  expect(output).toContain("9\n$INSUNITS\n70\n4\n");
  expect(output).toContain("8\nPANEL_BOUNDARY\n100\nAcDbPolyline\n90\n4\n70\n1\n");
  expect(output).toContain("8\nCUTOUTS\n100\nAcDbCircle\n10\n4\n20\n-6\n40\n4\n");
  expect(output).toContain("AcDbEllipse\n10\n4\n20\n-10\n11\n0\n21\n8\n40\n0.5\n");
  expect(output).toContain("AcDbLine\n10\n0\n20\n-2\n11\n8\n21\n-10\n");
  expect(output).toContain("AcDbPolyline\n90\n2\n70\n0\n10\n0\n20\n-2\n10\n8\n20\n-10\n");
  expect(output).toContain("8\nCUTOUTS\n100\nAcDbPolyline\n90\n3\n70\n1\n");
  expect(output.endsWith("0\nENDSEC\n0\nEOF\n")).toBe(true);
});

it("exports hardware-only sheets and keeps rotated Rittal drill centres separate from actual bores", () => {
  const project = parseProjectJson(readFileSync(new URL("../public/examples/rittal-ax-panel-hardware.json", import.meta.url), "utf8"));
  const [cabinet, rail] = project.sheets;
  expect(metricSheetProfiles(rail.document).map(graphic => graphic.kind)).toEqual(["rectangle", "rectangle"]);
  const [enclosure, plate] = cabinet.document.components;
  const document = { ...cabinet.document, draftingLayers: [{ id: "hidden", name: "Hidden", hidden: true }],
    components: [{ ...enclosure, layerId: "hidden" },
      { ...plate, rotation: 90 as const, properties: { ...plate.properties, customBoreDiameterMm: 10 } }] };
  const graphics = metricSheetProfiles(document);
  expect(graphics.filter(graphic => graphic.kind === "rectangle")).toMatchObject([
    { x1: plate.x - 137.5, x2: plate.x + 137.5, y1: plate.y - 165, y2: plate.y + 165 },
  ]);
  expect(graphics.filter(graphic => graphic.panelCutout)).toHaveLength(4);
  expect(graphics.filter(graphic => graphic.mountingCentre)).toHaveLength(8);
  expect(graphics.find(graphic => graphic.panelCutout)).toMatchObject({
    x1: plate.x + 120, x2: plate.x + 130, y1: plate.y - 145, y2: plate.y - 135,
  });
  const dxf = exportMetricProfileDxf(graphics).replaceAll("\r\n", "\n");
  expect(dxf).toContain("8\nMOUNTING_CENTRES\n100\nAcDbLine");
  expect(dxf).toContain("8\nCUTOUTS\n100\nAcDbCircle");
});
