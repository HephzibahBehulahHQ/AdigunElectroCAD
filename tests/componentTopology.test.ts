import { expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { applyGenericTopologyTerminals, genericTopologyChoices, genericTopologyTerminalsForChange } from "../src/cad/componentTopology";
import { genericComponentProfiles } from "../src/catalog/dolCatalog";
import type { CircuitDocument } from "../src/types/electrical";
import { encodeProject, parseProjectJson } from "../src/projects/projectSerialization";

function documentWithWires(componentId: string, terminalIds: string[]): CircuitDocument {
  const components = [{ id: componentId, definitionId: "generic.iec.interface-relay", reference: "K1", x: 0, y: 0, rotation: 0 as const, properties: {} }];
  const wires = terminalIds.map((terminalId, index) => ({
    id: `w${index}`,
    from: { componentId, terminalId },
    to: { componentId: `other-${index}`, terminalId: "t1" },
    points: [],
  }));
  return { id: "test", name: "Test", description: "", components, wires, revision: 1 };
}

it("offers only the terminal topologies supported by generic profiles", () => {
  expect(genericTopologyChoices("generic.iec.circuit-breaker", "poles")).toEqual([3, 4]);
  expect(genericTopologyChoices("generic.iec.interface-relay", "changeoverContacts")).toEqual([1, 2, 3]);
  expect(genericTopologyChoices("generic.iec.selector-switch", "contactForm")).toEqual(["NO", "NC"]);
  expect(genericTopologyChoices("generic.iec.plc-digital-io", "channelCount")).toEqual([4]);
});

it("maps generic relay contact-count edits to matching connectable terminal sets", () => {
  const relay = genericComponentProfiles.find(({ id }) => id === "generic.iec.interface-relay")!;
  const threePole = genericTopologyTerminalsForChange(relay.id, "changeoverContacts", 3);
  expect(threePole?.map(({ id }) => id)).toEqual(["a1", "a2", "11", "12", "14", "21", "22", "24", "31", "32", "34"]);

  const onePole = genericTopologyTerminalsForChange(relay.id, "changeoverContacts", 1)!;
  const doc = documentWithWires("k1", ["a1", "11", "31"]);
  const threePoleDocument = { ...doc, components: [{ ...doc.components[0], customTerminals: threePole!,
    terminalLabels: { "11": "Feed", "31": "Spare" } }] };
  const blocked = applyGenericTopologyTerminals(threePoleDocument, "k1", relay.terminals, onePole, new Set(["a1", "11", "31"]));
  expect(blocked.reason).toContain("31");
  expect(blocked.document).toBe(threePoleDocument);

  const disconnected = { ...threePoleDocument, wires: threePoleDocument.wires.slice(0, 2) };
  const applied = applyGenericTopologyTerminals(disconnected, "k1", relay.terminals, onePole, new Set(["a1", "11"]));
  expect(applied.document.components[0].customTerminals).toBeUndefined();
  expect(applied.document.components[0].terminalLabels).toEqual({ "11": "Feed" });
  expect(applied.document.wires).toBe(disconnected.wires);
  expect(applyGenericTopologyTerminals(disconnected, "k1", relay.terminals, onePole, new Set(["31"])).reason).toContain("31");
});

it("maps breaker pole edits and selector NO/NC edits to the available terminal labels", () => {
  expect(genericTopologyTerminalsForChange("generic.iec.circuit-breaker", "poles", 4)?.map(({ id }) => id)).toEqual([
    "l1-in", "l2-in", "l3-in", "l1-out", "l2-out", "l3-out", "n-in", "n-out", "aux-closed",
  ]);
  expect(genericTopologyTerminalsForChange("generic.iec.selector-switch", "contactForm", "NC")?.map(({ id }) => id)).toEqual(["21", "22"]);
  expect(genericTopologyTerminalsForChange("generic.iec.selector-switch", "contactForm", "NO")?.map(({ id }) => id)).toEqual(["13", "14"]);
});

it("rejects a generic PLC channel count that has no matching terminal set", () => {
  expect(genericTopologyTerminalsForChange("generic.iec.plc-digital-io", "channelCount", 4)).toHaveLength(7);
  expect(genericTopologyTerminalsForChange("generic.iec.plc-digital-io", "channelCount", 8)).toBeNull();
  expect(genericTopologyTerminalsForChange("generic.iec.circuit-breaker", "ratedCurrentA", 20)).toBeUndefined();
});

it("reopens the exact generic relay topology with a wire on an added contact", () => {
  const project = parseProjectJson(readFileSync(new URL("../public/examples/finder-3851-changeover-panel.json", import.meta.url), "utf8"));
  const { document } = project.sheets[1];
  const relay = document.components.find(component => component.id === "relay")!;
  relay.definitionId = "generic.iec.interface-relay";
  relay.properties = { changeoverContacts: 3 };
  relay.customTerminals = genericTopologyTerminalsForChange(relay.definitionId, "changeoverContacts", 3)!;
  const wire = document.wires.find(item => item.from.componentId === relay.id && item.from.terminalId === "14")!;
  wire.from.terminalId = "34";

  const reopened = parseProjectJson(JSON.stringify(encodeProject(project)));
  expect(reopened.sheets[1].document.components.find(component => component.id === relay.id)).toEqual(relay);
  expect(reopened.sheets[1].document.wires.find(item => item.id === wire.id)?.from.terminalId).toBe("34");

  const savedTerminals = relay.customTerminals;
  delete relay.customTerminals;
  relay.properties.changeoverContacts = 1;
  relay.terminalLabels = { "11": "Feed", "34": "Old NO" };
  wire.from.terminalId = "14";
  const repaired = parseProjectJson(JSON.stringify(encodeProject(project)));
  expect(repaired.sheets[1].document.components.find(component => component.id === relay.id)?.terminalLabels).toEqual({ "11": "Feed" });
  expect(repaired.sheets[1].document.wires.find(item => item.id === wire.id)?.from.terminalId).toBe("14");
  relay.terminalLabels = { unknown: "Invalid" };
  expect(() => parseProjectJson(JSON.stringify(encodeProject(project)))).toThrow("is not a catalog terminal");

  relay.properties.changeoverContacts = 3;
  relay.customTerminals = savedTerminals;
  relay.customTerminals = relay.customTerminals.map(pin => pin.id === "34" ? { ...pin, id: "wrong" } : pin);
  expect(() => parseProjectJson(JSON.stringify(encodeProject(project)))).toThrow("Saved terminals must match");
});
