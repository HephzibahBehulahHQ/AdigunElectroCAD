import { expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Schematic } from "../src/components/Schematic";
import { createSourcedDolMotorStarter } from "../src/projects/sourcedDolMotorStarter";
import { initialDolState } from "../src/simulation/dolSimulator";
import { genericComponentProfiles } from "../src/catalog/dolCatalog";
import { modeledCatalog } from "../src/catalog/modeledCatalog";
import { FunctionalSymbol, hasDedicatedFunctionalSymbol } from "../src/components/functionalSymbols";
import { powerTerminalOffset } from "../src/cad/componentGeometry";

it.each(["sensor-flow", "sensor-level", "sensor-vibration"])("joins the three powered sensor pins to the body (%s)", symbolId => {
  const markup = renderToStaticMarkup(createElement(FunctionalSymbol, { symbolId, x: 100, y: 100 }));
  expect(markup).toContain('data-sensor-lead="supply" d="M 53 82 H 70"');
  expect(markup).toContain('data-sensor-lead="signal" d="M 147 82 H 130"');
  expect(markup).toContain('data-sensor-lead="common" d="M 53 94 H 70"');
});

it.each(["signal-current-transmitter", "signal-resistance-transmitter"])("draws all three converter leads at the existing pins (%s)", symbolId => {
  const markup = renderToStaticMarkup(createElement(FunctionalSymbol, { symbolId, x: 100, y: 100 }));
  expect(markup).toContain('data-transmitter-lead="in" d="M 53 82 H 67"');
  expect(markup).toContain('data-transmitter-lead="out" d="M 147 82 H 133"');
  expect(markup).toContain('data-transmitter-lead="common" d="M 53 94 H 67"');
});

it("renders distinct leads at the AC control source line and neutral anchors", () => {
  const markup = renderToStaticMarkup(createElement(FunctionalSymbol, { symbolId: "control-supply", x: 100, y: 100 }));
  expect(markup).toContain('data-ac-supply-lead="line" d="M 147 88 H 124 V 82 H 112"');
  expect(markup).toContain('data-ac-supply-lead="neutral" d="M 147 112 H 124 V 92 H 112"');
});

it("draws all four safety relay contacts with the same open or closed state as the model", () => {
  for (const armed of [false, true]) {
    const markup = renderToStaticMarkup(createElement(FunctionalSymbol, {
      symbolId: "safety-relay-01", x: 0, y: 0,
      properties: { channelAClosed: true, channelBClosed: true, runtimeSafetyArmed: armed },
    }));
    for (const pair of ["13-14", "23-24", "33-34", "41-42"]) {
      const state = armed !== (pair === "41-42") ? "closed" : "open";
      expect(markup).toContain(`data-safety-contact="${pair}" data-state="${state}"`);
    }
  }
});

it("joins three-phase motor artwork to its existing phase and earth anchors", () => {
  for (const [symbolId, modelId] of [["motor-3p", "induction-motor-educational-v1"], ["motor-01", "catalog-induction-motor"]]) {
    const markup = renderToStaticMarkup(createElement(FunctionalSymbol, { symbolId, x: 100, y: 100 }));
    for (const id of ["u1", "v1", "w1", "pe"]) {
      const anchor = powerTerminalOffset(modelId, id)!;
      expect(markup).toContain(`data-motor-lead="${id}" d="M ${100 + anchor.x} ${100 + anchor.y}`);
    }
  }
});

it("renders each modeled electrical catalog family with a dedicated device symbol", () => {
  const genericOnly = [...new Set(modeledCatalog.map((definition) => definition.symbolId))]
    .filter((symbolId) => !hasDedicatedFunctionalSymbol(symbolId));
  expect(genericOnly).toEqual([]);
});

it("uses the actual component name for generic motor accessibility labels", () => {
  const motor = genericComponentProfiles.find((definition) => definition.id === "generic.iec.induction-motor")!;
  const markup = renderToStaticMarkup(createElement(FunctionalSymbol, {
    symbolId: motor.symbolId,
    x: 0,
    y: 0,
    componentName: motor.name,
  }));
  expect(markup).toContain('aria-label="Generic three-phase motor · 6 leads, three-phase induction motor"');
  expect(markup).not.toContain("Siemens SIMOTICS");
});

it("renders the DOL example as direct IEC symbols with visible terminal identities", () => {
  const markup = renderToStaticMarkup(createElement(Schematic, {
    document: createSourcedDolMotorStarter(),
    selectedComponentId: "",
    selectedWireId: "",
    simulation: initialDolState(),
    wireMode: false,
    wireStart: null,
    onSelect: () => {},
    onWireSelect: () => {},
    onTerminalSelect: () => {},
  }));
  expect(markup).not.toContain('class="free-symbol"');
  expect(markup).toContain("supply.l1-out");
  expect(markup).toContain("breaker.l1-in");
  expect(markup).toContain("motor.pe");
});

it.each(["logic-no", "logic-nc", "pushbutton-no", "pushbutton-nc"])("draws %s at the wire anchors and follows its contact state", (symbolId) => {
  const normallyClosed = symbolId.endsWith("-nc");
  for (const actuated of [false, true]) {
    const closed = normallyClosed !== actuated;
    const markup = renderToStaticMarkup(createElement(FunctionalSymbol, {
      symbolId, x: 100, y: 100, properties: { input: actuated, pressed: actuated },
    }));
    expect(markup).toContain(`data-state="${closed ? "closed" : "open"}"`);
    expect(markup).toContain(`M 53 100 H 89 L 111 ${closed ? 100 : 87} M 111 100 H 147`);
  }
});

it("renders the evaluated contact state without changing the saved design", () => {
  const document = { id: "control-state", name: "Control state", description: "", revision: 1, wires: [], components: [{
    id: "contact", definitionId: "logic.no-contact", reference: "S1", x: 200, y: 200, rotation: 0 as const, properties: { input: false },
  }] };
  const markup = renderToStaticMarkup(createElement(Schematic, {
    document, symbolStates: new Map([["contact", { input: true }]]),
    selectedComponentId: "", selectedWireId: "", simulation: initialDolState(), wireMode: false, wireStart: null,
    onSelect: () => {}, onWireSelect: () => {}, onTerminalSelect: () => {},
  }));
  expect(markup).toContain("Normally open contact, closed");
  expect(document.components[0].properties.input).toBe(false);
});
