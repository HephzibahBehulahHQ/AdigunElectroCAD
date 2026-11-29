import { expect, it } from "vitest";
import { applyGenericTopologyTerminals, genericTopologyChoices, genericTopologyTerminalsForChange } from "../src/cad/componentTopology";
import { genericComponentProfiles } from "../src/catalog/dolCatalog";
import type { CircuitDocument } from "../src/types/electrical";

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
  const threePoleDocument = { ...doc, components: [{ ...doc.components[0], customTerminals: threePole! }] };
  const blocked = applyGenericTopologyTerminals(threePoleDocument, "k1", relay.terminals, onePole, new Set(["a1", "11", "31"]));
  expect(blocked.reason).toContain("31");
  expect(blocked.document).toBe(threePoleDocument);

  const disconnected = { ...threePoleDocument, wires: threePoleDocument.wires.slice(0, 2) };
  const applied = applyGenericTopologyTerminals(disconnected, "k1", relay.terminals, onePole, new Set(["a1", "11"]));
  expect(applied.document.components[0].customTerminals).toBeUndefined();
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
