import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { catalogById } from "../src/catalog/dolCatalog";
import { ProjectLibraryPanel } from "../src/components/ProjectLibraryPanel";
import { validateCircuit } from "../src/electrical/topology";
import { createFourSheetVfdFeederWorkbook } from "../src/projects/fourSheetVfdFeederWorkbook";
import { createVfdFeederProject } from "../src/projects/vfdFeederProject";
import { resolveProjectNet, validateProjectContinuations } from "../src/projects/projectContinuations";
import { templateLibrary } from "../src/projects/templateLibrary";
import { verifyProjectTemplate } from "../src/projects/templateVerification";
import { executeCircuitModels } from "../src/simulation/circuitModels";

it("feeds the drive through independent busbar rails in either direction", () => {
  const { document } = createVfdFeederProject();
  const busbar = catalogById.get("panel.busbar-3p-n")!;
  const components = document.components.map(component => component.id === "drive"
    ? { ...component, properties: { ...component.properties, enabled: true, commandHz: 25 } }
    : component);
  components.push({ id: "busbar", definitionId: busbar.id, reference: "BB1", x: 400, y: 400, rotation: 0, properties: busbar.propertiesSchema });
  const wires = document.wires.flatMap(wire => {
    const match = /^breaker-(l[123])$/.exec(wire.id);
    if (!match) return [wire];
    const phase = match[1];
    return [
      { ...wire, to: { componentId: "busbar", terminalId: phase + "-right" } },
      { ...wire, id: "rail-" + phase, from: { componentId: "busbar", terminalId: phase + "-left" } },
    ];
  });
  const driveState = (connections: typeof wires) =>
    executeCircuitModels({ ...document, components, wires: connections }, catalogById).find(result => result.componentId === "drive")?.output.value;
  expect(driveState(wires)).toBe("25.0 Hz");
  for (const phase of ["l1", "l2", "l3"]) {
    expect(driveState(wires.filter(wire => wire.id !== "breaker-" + phase))).toBe("INPUT SUPPLY INCOMPLETE");
  }
});

it("registers an executable VFD feeder with real terminals and explicitly bounded generic assumptions", () => {
  const template = templateLibrary.find((item) => item.id === "vfd-motor-feeder")!;
  expect(template).toEqual(createVfdFeederProject());
  expect(validateCircuit(template.document, catalogById)).toEqual([]);
  expect(verifyProjectTemplate(template, catalogById)).toMatchObject({ passed: true, topologyIssues: [], failedExpectations: [] });
  expect(template.document.components.map((item) => item.definitionId)).toEqual([
    "generic.iec.ac-supply", "generic.iec.circuit-breaker", "generic.iec.variable-frequency-drive", "generic.iec.three-phase-motor",
  ]);
  expect(template.document.wires).toHaveLength(11);
  expect(template.document.components.find((item) => item.reference === "M1")?.properties).toMatchObject({ nominalSpeedRpm: 1500, ratedFrequencyHz: 50 });
  expect(template.operatingSequence?.map((step) => step.name)).toEqual(["Enable drive at 25 Hz", "Raise command to 50 Hz", "Disable drive"]);
});

it("inhibits every drive output when any input phase is disconnected and recovers when rewired", () => {
  const { document } = createVfdFeederProject();
  const enabled = {
    ...document,
    components: document.components.map(component => component.id === "drive"
      ? { ...component, properties: { ...component.properties, enabled: true, commandHz: 25 } }
      : component),
  };
  for (const phase of ["l1", "l2", "l3"]) {
    const disconnected = { ...enabled, wires: enabled.wires.filter(wire => wire.id !== `breaker-${phase}`) };
    const results = executeCircuitModels(disconnected, catalogById);
    expect(results.find(result => result.componentId === "drive")?.output.value).toBe("INPUT SUPPLY INCOMPLETE");
    expect(results.find(result => result.componentId === "motor")?.output.value).toBe("STANDBY");
  }
  const restored = executeCircuitModels(enabled, catalogById);
  expect(restored.find(result => result.componentId === "drive")?.output.value).toBe("25.0 Hz");
  expect(restored.find(result => result.componentId === "motor")?.output.value).toBe("750 rpm / 0 kW");
});

it("keeps phase and PE continuation identities linked across four workbook sheets", () => {
  const workbook = createFourSheetVfdFeederWorkbook();
  expect(workbook.sheets.map((sheet) => sheet.document.components[0].reference)).toEqual(["X1", "Q1", "U1", "M1"]);
  expect(validateProjectContinuations(workbook)).toEqual([]);
  expect(workbook.continuations?.map((item) => item.label)).toEqual(["L1", "L2", "L3", "L1_VFD", "L2_VFD", "L3_VFD", "U1_MOTOR", "V1_MOTOR", "W1_MOTOR", "PE"]);
  expect(workbook.continuations?.find((item) => item.label === "PE")?.points.map((point) => point.role)).toEqual(["source", "continuation", "destination"]);
  expect(resolveProjectNet(workbook, { sheetId: "vfd-supply", endpoint: { componentId: "supply", terminalId: "pe" } })).toHaveLength(3);
});

it("offers the four-sheet workbook from the selected VFD project entry", () => {
  const selected = templateLibrary.find((item) => item.id === "vfd-motor-feeder")!;
  const markup = renderToStaticMarkup(createElement(ProjectLibraryPanel, {
    active: true,
    templates: templateLibrary,
    selected,
    verification: verifyProjectTemplate(selected, catalogById),
    onSelect: () => {},
    onLoad: () => {},
    onOpenWorkbook: () => {},
    onOpenFourSheetWorkbook: () => {},
    onOpenStarDeltaWorkbook: () => {},
    onOpenReversingWorkbook: () => {},
    onOpenTwoMotorWorkbook: () => {},
    onOpenVfdWorkbook: () => {},
  }));
  expect(markup).toContain("Open 4-sheet VFD feeder");
  expect(markup).toContain("Load into Free Sheet");
});

