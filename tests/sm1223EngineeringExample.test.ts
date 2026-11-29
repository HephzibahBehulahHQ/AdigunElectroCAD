import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { catalogById } from "../src/catalog/dolCatalog";
import { encodeProject, parseProjectJson } from "../src/projects/projectSerialization";
import { evaluateWiredControl } from "../src/simulation/wiredControl";
import { executeCircuitModels } from "../src/simulation/circuitModels";

it("reopens the linked SM 1223 example with distinct connector endpoints and a working field pilot", () => {
  const file = new URL("../public/examples/siemens-sm1223-input-wiring.json", import.meta.url);
  const project = parseProjectJson(readFileSync(file, "utf8"));
  expect(parseProjectJson(JSON.stringify(encodeProject(project)))).toEqual(project);
  const [panel, circuit] = project.sheets;
  expect(panel.document.drawingGrid?.units).toBe("mm");
  const outlines = panel.document.graphics!;
  expect(outlines.map(({ x1, x2, y1, y2 }) => [x2 - x1, y2 - y1])).toEqual([[45, 100], [75, 100]]);
  for (const outline of outlines) expect(outline.deviceLink).toEqual({ sheetId: circuit.id, componentId: "io" });
  const document = circuit.document;
  expect(document.wires.filter(wire => wire.to.componentId === "io").map(wire => wire.to.terminalId))
    .toEqual(["x10-1", "x10-2", "x10-3", "x10-4"]);
  expect(evaluateWiredControl(document, catalogById).get("lamp")?.energized).toBe(false);
  const components = document.components.map(component => component.id === "command"
    ? { ...component, properties: { ...component.properties, pressed: true } }
    : component);
  expect(evaluateWiredControl({ ...document, components }, catalogById).get("lamp"))
    .toMatchObject({ energized: true, voltageV: 24 });
  const inputs = (wires = document.wires) => executeCircuitModels({ ...document, components, wires }, catalogById).find(run => run.componentId === "io")?.output.value;
  expect(inputs()).toBe("I0");
  expect(inputs(document.wires.filter(wire => wire.id !== "io-i0"))).toBe("None");
  expect(inputs(document.wires.filter(wire => wire.id !== "io-common-one"))).toBe("None");
  expect(inputs(document.wires.filter(wire => wire.id !== "io-m"))).toBe("UNPOWERED");
});

it("reads each SM 1223 channel only against its own group common", () => {
  const file = new URL("../public/examples/siemens-sm1223-input-wiring.json", import.meta.url);
  const { document } = parseProjectJson(readFileSync(file, "utf8")).sheets[1];
  const base = document.wires.filter(wire => !["io-i0", "io-common-one"].includes(wire.id));
  const connect = (id: string, from: string, to: string) => ({ id, from: { componentId: "dc", terminalId: from },
    to: { componentId: "io", terminalId: to }, points: [] });
  const commons = [connect("common-x10", "zero-out", "x10-3"), connect("common-x11", "zero-out", "x11-3")];
  const inputs = ["x10-4", "x10-5", "x10-6", "x10-7", "x11-4", "x11-5", "x11-6", "x11-7"].map((pin, index) =>
    connect(`input-${index}`, "plus-out", pin));
  const read = (...wires: typeof base) => executeCircuitModels({ ...document, wires: [...base, ...wires] }, catalogById)
    .find(run => run.componentId === "io")?.output.value;
  for (const [index, input] of inputs.entries()) expect(read(...commons, input)).toBe(`I${index}`);
  expect(read(...commons, ...inputs)).toBe("I0, I1, I2, I3, I4, I5, I6, I7");
  expect(read(commons[0], ...inputs)).toBe("I0, I1, I2, I3");
  expect(read(commons[1], ...inputs)).toBe("I4, I5, I6, I7");
  expect(read(...inputs)).toBe("None");
  expect(read(...commons, connect("reversed", "zero-out", "x11-7"))).toBe("None");
});
