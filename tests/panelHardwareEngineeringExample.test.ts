import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { catalogById } from "../src/catalog/dolCatalog";
import { terminalAnchors } from "../src/cad/terminalAnchors";
import { encodeProject, parseProjectJson } from "../src/projects/projectSerialization";
import { createProjectWideReport, panelCutoutTable } from "../src/reports/projectReport";

it("reopens the millimetre panel hardware example without electrical terminals", () => {
  const file = new URL("../public/examples/rittal-ax-panel-hardware.json", import.meta.url);
  const project = parseProjectJson(readFileSync(file, "utf8"));
  expect(parseProjectJson(JSON.stringify(encodeProject(project)))).toEqual(project);
  const [cabinet, cutPlan, entryPlate] = project.sheets;
  for (const { document } of project.sheets) {
    expect(document.drawingGrid?.units).toBe("mm");
    expect(document.wires).toEqual([]);
    expect(terminalAnchors(document)).toEqual([]);
    for (const component of document.components) {
      expect(catalogById.get(component.definitionId)?.terminals).toEqual([]);
    }
  }
  expect(cabinet.document.components).toHaveLength(2);
  expect(cutPlan.document.components).toHaveLength(2);
  expect(entryPlate.document.components).toHaveLength(0);
  expect(cabinet.document.components.map(({ properties }) => [properties.widthMm, properties.heightMm, properties.depthMm]))
    .toEqual([[380, 300, 210], [330, 275, 2]]);
  const [rail, trunking] = cutPlan.document.components;
  expect(rail.properties).toMatchObject({ widthMm: 35, cutLengthMm: 220 });
  expect(trunking.properties).toMatchObject({ widthMm: 100, lengthMm: 220 });
  const entryGraphics = entryPlate.document.graphics ?? [];
  expect(entryGraphics.map(graphic => graphic.deviceLink)).toEqual(
    Array.from({ length: 4 }, () => ({ sheetId: cabinet.id, componentId: cabinet.document.components[0].id })),
  );
  const report = createProjectWideReport(project, catalogById);
  expect(report.cutouts).toHaveLength(3);
  expect(report.cutouts.map(({ bounds }) => [bounds.right - bounds.left, bounds.bottom - bounds.top]))
    .toEqual([[32, 32], [24, 24], [18, 18]]);
  expect(panelCutoutTable(report).rows.map(row => row.slice(-3))).toEqual([
    ["Entry plate blank", "70", "70"],
    ["Entry plate blank", "160", "70"],
    ["Entry plate blank", "250", "70"],
  ]);
  expect(report.validation.filter(({ code }) => code.startsWith("panel-cutout-") || code === "unresolved-panel-device")).toEqual([]);

  const [blank] = entryGraphics;
  const secondPanel = { ...blank, id: "second-blank", name: "Second blank", x2: 485 };
  const overlappingProject = { ...project, sheets: [cabinet, cutPlan,
    { ...entryPlate, document: { ...entryPlate.document, graphics: [...entryGraphics, secondPanel] } }] };
  const ambiguous = panelCutoutTable(createProjectWideReport(overlappingProject, catalogById));
  expect(ambiguous.rows.map(row => row.slice(-3))).toEqual([
    ["", "", ""],
    ["Entry plate blank", "160", "70"],
    ["Entry plate blank", "250", "70"],
  ]);
});
