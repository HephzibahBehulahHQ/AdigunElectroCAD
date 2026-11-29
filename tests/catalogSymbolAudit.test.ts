import { CatalogTree, CATALOG_CATEGORY_PAGE_SIZE } from "../src/components/CatalogTree";
import { indexComponentCatalog } from "../src/catalog/catalogSearch";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { catalogById, componentCatalog, componentLibraryById, componentLibraryCatalog } from "../src/catalog/dolCatalog";
import { canConnectTerminals } from "../src/electrical/topology";
import { initialSchematicSymbolSize, terminalAnchors } from "../src/cad/terminalAnchors";
import { FunctionalSymbol } from "../src/components/functionalSymbols";
import { SixTerminalWindings } from "../src/components/Schematic";
import { isSinglePoleSwitchingSymbol, supportsGridBreakerLayout } from "../src/catalog/numberedBreakerPoles";
import { defaultSchematicLayout } from "../src/cad/componentGeometry";
import { encodeProject, parseProjectJson } from "../src/projects/projectSerialization";
import { createBlankProject } from "../src/projects/starterProject";

it("reopens grid breaker leads while preserving the legacy geometry of older placements", () => {
  const definition = componentLibraryCatalog.find(item => item.symbolId === "breaker-acti9-4pn")!;
  const project = createBlankProject();
  const { document } = project.sheets[0];
  const legacy = { id: "legacy", definitionId: definition.id, reference: "Q1", x: 200, y: 200, rotation: 0 as const, properties: definition.propertiesSchema };
  const modern = { ...legacy, id: "modern", reference: "Q2", x: 400, schematicLayout: "grid-breaker" as const };
  document.components = [legacy, modern];
  const reopened = parseProjectJson(JSON.stringify(encodeProject(project))).sheets[0].document;
  expect(terminalAnchors(reopened)).toEqual(terminalAnchors(document));
  expect(reopened.components[0].schematicLayout).toBeUndefined();
  expect(reopened.components[1].schematicLayout).toBe("grid-breaker");
  const markup = renderToStaticMarkup(createElement(FunctionalSymbol, {
    symbolId: definition.symbolId, x: modern.x, y: modern.y, schematicLayout: "grid-breaker",
  }));
  for (const x of [340, 380, 420, 460]) {
    expect(markup).toContain(`M ${x} 160 V`);
    expect(markup).toContain(`M ${x} 208 V 240`);
  }
});
import type { CircuitDocument } from "../src/types/electrical";

it("audits rendering and terminal identity across selectable and stored definitions", () => {
  const selectable = new Set(componentLibraryCatalog.map(({ id }) => id));
  const rows = new Map<string, { records: number; selectable: number; dedicatedMarkup: number; anchorMatch: number }>();
  const fallback: string[] = [];
  const badAnchors: string[] = [];
  const badTransforms: string[] = [];
  for (const definition of componentCatalog) {
    const row = rows.get(definition.category) ?? { records: 0, selectable: 0, dedicatedMarkup: 0, anchorMatch: 0 };
    rows.set(definition.category, row);
    row.records++;
    if (selectable.has(definition.id)) row.selectable++;
    const markup = renderToStaticMarkup(createElement(FunctionalSymbol, {
      symbolId: definition.symbolId, componentName: definition.name,
      properties: definition.propertiesSchema, x: 0, y: 0,
    }));
    if ((markup && !markup.includes("data-symbol-fallback")) || definition.simulationModelId === "six-terminal-windings" || (definition.id === "user.drawn-symbol" && !selectable.has(definition.id))) row.dedicatedMarkup++;
    else fallback.push(definition.id);
    const document: CircuitDocument = {
      id: "catalog-audit", name: "Catalog audit", description: "", revision: 1, wires: [],
      components: [{ id: "audit", definitionId: definition.id, reference: "X", x: 0, y: 0, rotation: 0, properties: definition.propertiesSchema }],
    };
    const anchors = terminalAnchors(document);
    const terminalIds = definition.terminals.map(({ id }) => id);
    if (new Set(terminalIds).size === terminalIds.length &&
      anchors.map(({ endpoint }) => endpoint.terminalId).join(",") === terminalIds.join(",") &&
      anchors.every(({ x, y }) => Number.isFinite(x) && Number.isFinite(y)) &&
      new Set(anchors.map(({ x, y }) => `${x},${y}`)).size === anchors.length) row.anchorMatch++;
    else badAnchors.push(definition.id);
    const [component] = document.components;
    if (selectable.has(definition.id) && anchors.length >= 2) {
      const layout = defaultSchematicLayout(definition);
      const placed = terminalAnchors({ ...document, components: [{ ...component, size: initialSchematicSymbolSize(definition.id), schematicLayout: layout }] });
      expect(placed.every(({ x, y }) =>
        Math.abs(x / 20 - Math.round(x / 20)) < 1e-8 && Math.abs(y / 20 - Math.round(y / 20)) < 1e-8
      ), definition.id).toBe(true);
      const pitch = Math.min(...placed.flatMap((pin, index) =>
        placed.slice(index + 1).map(other => Math.hypot(pin.x - other.x, pin.y - other.y))));
      if (anchors.length === 2) {
        const [first, second] = anchors;
        const originalSpan = Math.hypot(first.x - second.x, first.y - second.y);
        const minimumSpan = layout === "grid-indicator-lamp" || layout === "grid-solenoid" || layout === "grid-feed-through" || layout === "grid-selector-switch" || layout === "grid-window-ct" || layout === "grid-temperature-probe" || layout === "grid-hydraulic" || layout === "grid-control-supply" || isSinglePoleSwitchingSymbol(definition.symbolId) || ["pushbutton-no", "pushbutton-nc"].includes(definition.symbolId) ? 120 : 96;
        expect(pitch, definition.id).toBeCloseTo(Math.max(originalSpan, minimumSpan));
        if (minimumSpan === 120) {
          for (const pin of placed) {
            expect(pin.x / 20, definition.id).toBeCloseTo(Math.round(pin.x / 20));
            expect(pin.y / 20, definition.id).toBeCloseTo(Math.round(pin.y / 20));
          }
        }
      } else {
        expect(pitch, definition.id).toBeGreaterThanOrEqual(20 - 1e-8);
      }
      if (layout === "grid-load-cell") {
        expect(placed.map(pin => pin.endpoint)).toEqual(anchors.map(pin => pin.endpoint));
        expect(placed.every(pin => Math.abs(pin.x) === 60 && pin.y % 20 === 0), definition.id).toBe(true);
        expect(new Set(placed.map(pin => `${pin.x},${pin.y}`)).size, definition.id).toBe(7);
      }
      if (layout === "grid-encoder") {
        expect(placed.map(pin => pin.endpoint)).toEqual(anchors.map(pin => pin.endpoint));
        expect(placed.every(pin => Math.abs(pin.x) === 60 && pin.y % 20 === 0), definition.id).toBe(true);
        expect(new Set(placed.map(pin => `${pin.x},${pin.y}`)).size, definition.id).toBe(anchors.length);
      }
      if (layout === "grid-vovg") {
        expect(placed.map(pin => pin.endpoint)).toEqual(anchors.map(pin => pin.endpoint));
        expect(placed.every(pin => pin.x % 20 === 0 && pin.y % 20 === 0), definition.id).toBe(true);
        expect(new Set(placed.map(pin => `${pin.x},${pin.y}`)).size, definition.id).toBe(anchors.length);
        const gridMarkup = renderToStaticMarkup(createElement(FunctionalSymbol, {
          symbolId: definition.symbolId, x: 0, y: 0, schematicLayout: layout,
        }));
        for (const pin of placed) {
          expect(gridMarkup).toMatch(new RegExp(`data-vovg-grid-lead="${pin.endpoint.terminalId}" d="[^"]*(?:V ${pin.y}|H ${pin.x})"`));
        }
      }
      if (layout === "grid-contactor") {
        expect(placed.map(pin => pin.endpoint)).toEqual(anchors.map(pin => pin.endpoint));
        expect(placed.every(pin => pin.x % 20 === 0 && pin.y % 20 === 0), definition.id).toBe(true);
        const gridMarkup = renderToStaticMarkup(createElement(FunctionalSymbol, {
          symbolId: definition.symbolId, properties: definition.propertiesSchema, x: 0, y: 0, schematicLayout: layout, hasNcAuxiliary: anchors.some(pin => pin.endpoint.terminalId === "aux-21"),
        }));
        expect(gridMarkup.match(/data-contactor-main/g)).toHaveLength(3);
        expect(gridMarkup).toContain('data-contactor-coil=""');
        expect(gridMarkup).toContain('data-contactor-aux="13" data-state="open"');
        expect(gridMarkup.includes('data-contactor-aux="21" data-state="closed"')).toBe(anchors.some(pin => pin.endpoint.terminalId === "aux-21"));
      }
      if (layout === "grid-overload") {
        expect(placed.map(pin => pin.endpoint)).toEqual(anchors.map(pin => pin.endpoint));
        expect(placed.every(pin => pin.x % 20 === 0 && pin.y % 20 === 0)).toBe(true);
        const gridMarkup = renderToStaticMarkup(createElement(FunctionalSymbol, {
          symbolId: definition.symbolId, properties: { tripped: true }, x: 0, y: 0, schematicLayout: layout,
        }));
        expect(gridMarkup).toContain('data-overload-contact="95/96" data-state="open" d="M -60 -20');
        expect(gridMarkup).toContain('data-overload-contact="97/98" data-state="closed" d="M 60 -20');
        for (const x of [-40, 0, 40]) expect(gridMarkup).toContain(`M ${x} -40 V -12`);
      }
      if (layout === "grid-six-lead-motor") {
        expect(placed.map(pin => pin.endpoint)).toEqual(anchors.map(pin => pin.endpoint));
        expect(placed.every(pin => pin.x % 20 === 0 && pin.y % 20 === 0)).toBe(true);
        const gridMarkup = renderToStaticMarkup(createElement(SixTerminalWindings, { x: 0, y: 0, grid: true }));
        for (const x of [-40, 0, 40]) expect(gridMarkup).toContain(`M ${x} -40 V -21`);
        expect(gridMarkup).toContain("M -60 0 H -54");
      }
      if (layout === "grid-standard-breaker") {
        expect(placed.map(pin => pin.endpoint)).toEqual(anchors.map(pin => pin.endpoint));
        expect(placed.every(pin => pin.x % 20 === 0 && pin.y % 20 === 0), definition.id).toBe(true);
        const feedback = placed.some(pin => pin.endpoint.terminalId === "aux-closed");
        const gridMarkup = renderToStaticMarkup(createElement(FunctionalSymbol, {
          symbolId: definition.symbolId, properties: definition.propertiesSchema, x: 0, y: 0, schematicLayout: layout, hasBreakerFeedback: feedback,
        }));
        expect(gridMarkup.match(/data-breaker-contact/g)).toHaveLength(Number(definition.propertiesSchema.poles));
        expect(gridMarkup.includes("data-breaker-feedback")).toBe(feedback);
      }
      if (layout === "grid-three-phase-supply") {
        expect(placed.map(pin => pin.endpoint)).toEqual(anchors.map(pin => pin.endpoint));
        expect(placed.map(({ x, y }) => [x, y])).toEqual([
          [-40, placed[0].y], [0, placed[0].y], [40, placed[0].y], [60, 0],
        ]);
        expect(Math.abs(placed[0].y)).toBe(40);
        const gridMarkup = renderToStaticMarkup(createElement(FunctionalSymbol, {
          symbolId: definition.symbolId, x: 0, y: 0, schematicLayout: layout,
        }));
        expect(gridMarkup).toContain(`M -40 ${placed[0].y} V`);
        expect(gridMarkup).toContain("M 60 0 H 46");
      }
      if (layout === "grid-climate-power" || layout === "grid-hvac-control") {
        expect(placed.map(pin => pin.endpoint)).toEqual(anchors.map(pin => pin.endpoint));
        const markup = renderToStaticMarkup(createElement(FunctionalSymbol, {
          symbolId: definition.symbolId, x: 0, y: 0, schematicLayout: layout,
        }));
        const attribute = layout === "grid-climate-power" ? "data-climate-power-lead" : "data-hvac-lead";
        for (const pin of placed) {
          expect(pin.x % 20 === 0 && pin.y % 20 === 0).toBe(true);
          expect(markup).toContain(attribute + '="' + pin.endpoint.terminalId + '" d="M ' + pin.x + ' ' + pin.y + ' ');
        }
      }
      if (layout === "grid-dual-monitoring" || layout === "grid-phase-monitor") {
        expect(placed.map(pin => pin.endpoint)).toEqual(anchors.map(pin => pin.endpoint));
        const markup = renderToStaticMarkup(createElement(FunctionalSymbol, {
          symbolId: definition.symbolId, x: 0, y: 0, schematicLayout: layout,
        }));
        const attribute = layout === "grid-dual-monitoring" ? "data-dual-relay-lead" : "data-phase-monitor-lead";
        for (const pin of placed) {
          expect(pin.x % 20 === 0 && pin.y % 20 === 0).toBe(true);
          expect(markup).toContain(attribute + '="' + pin.endpoint.terminalId + '" d="M ' + pin.x + ' ' + pin.y + ' ');
        }
      }
      if (layout === "grid-charge-controller" || layout === "grid-distribution-board") {
        expect(placed.map(pin => pin.endpoint)).toEqual(anchors.map(pin => pin.endpoint));
        const markup = renderToStaticMarkup(createElement(FunctionalSymbol, {
          symbolId: definition.symbolId, x: 0, y: 0, schematicLayout: layout,
        }));
        const attribute = layout === "grid-charge-controller" ? "data-charge-controller-lead" : "data-distribution-board-lead";
        for (const pin of placed) {
          expect(pin.x % 20 === 0 && pin.y % 20 === 0).toBe(true);
          expect(markup).toContain(attribute + '="' + pin.endpoint.terminalId + '" d="M ' + pin.x + ' ' + pin.y + ' ');
        }
      }
      if (layout === "grid-renewable-ac") {
        expect(placed.map(pin => pin.endpoint)).toEqual(anchors.map(pin => pin.endpoint));
        const markup = renderToStaticMarkup(createElement(FunctionalSymbol, {
          symbolId: definition.symbolId, x: 0, y: 0, schematicLayout: layout,
        }));
        const attribute = definition.symbolId === "solar-grid-tie-two-pole" ? "data-grid-tie-lead" : "data-inverter-lead";
        for (const pin of placed) {
          expect(pin.x % 20 === 0 && pin.y % 20 === 0).toBe(true);
          expect(markup).toContain(attribute + '="' + pin.endpoint.terminalId + '" d="M ' + pin.x + ' ' + pin.y + ' ');
        }
      }
      if (layout === "grid-renewable-dc" || layout === "grid-busbar") {
        expect(placed.map(pin => pin.endpoint)).toEqual(anchors.map(pin => pin.endpoint));
        const markup = renderToStaticMarkup(createElement(FunctionalSymbol, {
          symbolId: definition.symbolId, x: 0, y: 0, schematicLayout: layout,
        }));
        const attribute = layout === "grid-busbar" ? "data-busbar-lead" : "data-renewable-dc-lead";
        for (const pin of placed) {
          expect(pin.x % 20 === 0 && pin.y % 20 === 0).toBe(true);
          expect(markup).toContain(attribute + '="' + pin.endpoint.terminalId + '" d="M ' + pin.x + ' ' + pin.y + ' ');
        }
      }
      if (layout === "grid-cable-power" || layout === "grid-cable-shielded") {
        expect(placed.map(pin => pin.endpoint)).toEqual(anchors.map(pin => pin.endpoint));
        const markup = renderToStaticMarkup(createElement(FunctionalSymbol, {
          symbolId: definition.symbolId, x: 0, y: 0, schematicLayout: layout,
        }));
        for (const pin of placed) {
          expect(pin.x % 20 === 0 && pin.y % 20 === 0).toBe(true);
          expect(markup).toContain('data-cable-model-lead="' + pin.endpoint.terminalId + '" d="M ' + pin.x + ' ' + pin.y + ' ');
        }
      }
      if (layout === "grid-panel-control") {
        expect(placed.map(pin => pin.endpoint)).toEqual(anchors.map(pin => pin.endpoint));
        expect(placed.map(({ x, y }) => [x, y])).toEqual([[-60, 0], [60, 0], [0, 40]]);
        const markup = renderToStaticMarkup(createElement(FunctionalSymbol, {
          symbolId: definition.symbolId, x: 0, y: 0, schematicLayout: layout,
        }));
        expect(markup).toMatch(/data-panel-control-leads="" d="M -60 0 H -(12|22) M 60 0 H (12|22) M 0 40 V 24"/);
      }
      if (layout === "grid-monitoring") {
        expect(placed.map(pin => pin.endpoint)).toEqual(anchors.map(pin => pin.endpoint));
        expect(placed.map(({ x, y }) => [x, y])).toEqual([[-60, 0], [60, 0], [0, 40]]);
        const markup = renderToStaticMarkup(createElement(FunctionalSymbol, {
          symbolId: definition.symbolId, x: 0, y: 0, schematicLayout: layout,
        }));
        expect(markup).toContain('data-monitoring-lead="in" d="M -60 0 H -31"');
        expect(markup).toContain('data-monitoring-lead="out" d="M 60 0 H 31"');
        expect(markup).toContain('data-monitoring-lead="common" d="M 0 40 V 11"');
      }
      if (layout === "grid-compressor") {
        expect(placed.map(pin => pin.endpoint)).toEqual(anchors.map(pin => pin.endpoint));
        const markup = renderToStaticMarkup(createElement(FunctionalSymbol, {
          symbolId: definition.symbolId, x: 0, y: 0, schematicLayout: layout,
        }));
        for (const pin of placed) {
          expect(pin.x % 20 === 0 && pin.y % 20 === 0).toBe(true);
          expect(markup).toContain('data-compressor-lead="' + pin.endpoint.terminalId + '" d="M ' + pin.x + ' ' + pin.y + ' ');
        }
      }
      if (layout === "grid-pneumatic-control") {
        expect(placed.map(pin => pin.endpoint)).toEqual(anchors.map(pin => pin.endpoint));
        const markup = renderToStaticMarkup(createElement(FunctionalSymbol, {
          symbolId: definition.symbolId, x: 0, y: 0, schematicLayout: layout,
        }));
        for (const pin of placed) {
          expect(pin.x % 20 === 0 && pin.y % 20 === 0).toBe(true);
          expect(markup).toContain('data-pneumatic-control-lead="' + pin.endpoint.terminalId + '" d="M ' + pin.x + ' ' + pin.y + ' ');
        }
      }
      if (layout === "grid-panel-meter") {
        expect(placed.map(pin => pin.endpoint)).toEqual(anchors.map(pin => pin.endpoint));
        const markup = renderToStaticMarkup(createElement(FunctionalSymbol, {
          symbolId: definition.symbolId, x: 0, y: 0, schematicLayout: layout,
        }));
        for (const pin of placed) {
          expect(pin.x % 20 === 0 && pin.y % 20 === 0).toBe(true);
          expect(markup).toContain("M " + pin.x + " " + pin.y + " H ");
        }
      }
      if (layout === "grid-feed-through") {
        expect(placed.map(pin => pin.endpoint)).toEqual(anchors.map(pin => pin.endpoint));
        expect(placed.map(({ x, y }) => [x, y])).toEqual([[-60, 0], [60, 0]]);
        const markup = renderToStaticMarkup(createElement(FunctionalSymbol, {
          symbolId: definition.symbolId, x: 0, y: 0, schematicLayout: layout,
        }));
        expect(markup).toContain('data-terminal-block-lead="1" d="M -60 0 H -22"');
        expect(markup).toContain('data-terminal-block-lead="2" d="M 60 0 H 22"');
      }
      if (layout === "grid-selector-switch") {
        expect(placed.map(pin => pin.endpoint)).toEqual(anchors.map(pin => pin.endpoint));
        expect(placed.map(({ x, y }) => [x, y])).toEqual([[-60, 0], [60, 0]]);
        const markup = renderToStaticMarkup(createElement(FunctionalSymbol, {
          symbolId: definition.symbolId, x: 0, y: 0, schematicLayout: layout,
        }));
        expect(markup).toContain("M -60 0 H -12 M 12 0 H 60");
      }
      if (layout === "grid-fuse") {
        expect(placed.map(pin => pin.endpoint)).toEqual(anchors.map(pin => pin.endpoint));
        const markup = renderToStaticMarkup(createElement(FunctionalSymbol, {
          symbolId: definition.symbolId, x: 0, y: 0, schematicLayout: layout,
        }));
        expect(placed).toHaveLength(6);
        for (const pin of placed) {
          expect(pin.x % 20 === 0 && Math.abs(pin.y) === 40).toBe(true);
          expect(markup).toContain(pin.y < 0 ? "M " + pin.x + " -40 V -10" : "M " + pin.x + " 10 V 40");
        }
      }
      if (layout === "grid-indicator-lamp") {
        expect(placed.map(pin => pin.endpoint)).toEqual(anchors.map(pin => pin.endpoint));
        expect(placed.map(({ x, y }) => [x, y])).toEqual([[-60, 0], [60, 0]]);
        const markup = renderToStaticMarkup(createElement(FunctionalSymbol, {
          symbolId: definition.symbolId, x: 0, y: 0, schematicLayout: layout,
        }));
        expect(markup).toContain("M -60 0 H -12 M 12 0 H 60");
      }
      if (layout === "grid-pilz-relay") {
        expect(placed.map(pin => pin.endpoint)).toEqual(anchors.map(pin => pin.endpoint));
        expect(placed).toHaveLength(16);
        expect(new Set(placed.map(pin => pin.x + "," + pin.y)).size).toBe(16);
        const markup = renderToStaticMarkup(createElement(FunctionalSymbol, {
          symbolId: definition.symbolId, x: 0, y: 0, schematicLayout: layout,
        }));
        for (const pin of placed) {
          expect(pin.x % 20 === 0 && pin.y % 20 === 0).toBe(true);
          expect(markup).toContain('data-safety-relay-lead="' + pin.endpoint.terminalId + '" d="M ' + pin.x + ' ' + pin.y + ' ');
        }
      }
      if (layout === "grid-motor-starter") {
        expect(placed.map(pin => pin.endpoint)).toEqual(anchors.map(pin => pin.endpoint));
        expect(placed).toHaveLength(12);
        expect(new Set(placed.map(pin => pin.x + "," + pin.y)).size).toBe(12);
        expect(placed.every(pin => pin.x % 20 === 0 && pin.y % 20 === 0)).toBe(true);
        const markup = renderToStaticMarkup(createElement(FunctionalSymbol, {
          symbolId: definition.symbolId, x: 0, y: 0, schematicLayout: layout,
        }));
        expect(markup).toContain('data-starter-coil-lead="a1" d="M -20 -60 V -47 H -16"');
        expect(markup).toContain('data-starter-coil-lead="a2" d="M 20 -60 V -47 H 16"');
        expect(markup).toContain("M -60 -20 H -43");
        expect(markup).toContain("V 20 H 60");
      }
      if (layout === "grid-dc-supply") {
        expect(placed.map(pin => pin.endpoint)).toEqual(anchors.map(pin => pin.endpoint));
        expect(placed).toHaveLength(6);
        const markup = renderToStaticMarkup(createElement(FunctionalSymbol, {
          symbolId: definition.symbolId, x: 0, y: 0, schematicLayout: layout,
        }));
        for (const pin of placed) {
          expect(pin.x % 20 === 0 && pin.y % 20 === 0).toBe(true);
          expect(markup).toContain('data-supply-lead="' + pin.endpoint.terminalId + '" d="M ' + pin.x + ' ' + pin.y + ' ');
        }
      }
      if (layout === "grid-solenoid") {
        expect(placed.map(pin => pin.endpoint)).toEqual(anchors.map(pin => pin.endpoint));
        expect(placed.map(({ x, y }) => [x, y])).toEqual([[-60, -60], [-60, 60]]);
        const markup = renderToStaticMarkup(createElement(FunctionalSymbol, {
          symbolId: definition.symbolId, x: 0, y: 0, schematicLayout: layout,
        }));
        expect(markup).toContain("M -60 -60 H -40 V -12 H -24");
        expect(markup).toContain("M -60 60 H -40 V 12 H -24");
      }
      if (layout === "grid-vfd") {
        expect(placed.map(pin => pin.endpoint)).toEqual(anchors.map(pin => pin.endpoint));
        const markup = renderToStaticMarkup(createElement(FunctionalSymbol, {
          symbolId: definition.symbolId, x: 0, y: 0, schematicLayout: layout,
        }));
        for (const pin of placed) {
          expect(pin.x % 20 === 0 && pin.y % 20 === 0).toBe(true);
          expect(markup).toContain('data-vfd-lead="' + pin.endpoint.terminalId + '" d="M ' + pin.x + ' ' + pin.y + ' ');
        }
      }
      if (layout === "grid-timer") {
        expect(placed.map(pin => pin.endpoint)).toEqual(anchors.map(pin => pin.endpoint));
        const markup = renderToStaticMarkup(createElement(FunctionalSymbol, {
          symbolId: definition.symbolId, x: 0, y: 0, schematicLayout: layout,
        }));
        for (const pin of placed) {
          expect(pin.x % 20 === 0 && pin.y % 20 === 0).toBe(true);
          expect(markup).toContain('data-timer-lead="' + pin.endpoint.terminalId + '" d="M ' + pin.x + ' ' + pin.y + ' ');
        }
      }
      if (layout === "grid-plc-digital-io") {
        expect(placed.map(pin => pin.endpoint)).toEqual(anchors.map(pin => pin.endpoint));
        const markup = renderToStaticMarkup(createElement(FunctionalSymbol, {
          symbolId: definition.symbolId, x: 0, y: 0, schematicLayout: layout,
        }));
        expect(markup.match(/data-plc-io-lead/g)).toHaveLength(7);
        for (const pin of placed) {
          expect(pin.x % 20 === 0 && pin.y % 20 === 0).toBe(true);
          expect(markup).toContain('data-plc-io-lead="' + pin.endpoint.terminalId + '" d="M ' + pin.x + ' ' + pin.y + ' ');
        }
      }
      if (layout === "grid-sm1223") {
        expect(placed.map(pin => pin.endpoint)).toEqual(anchors.map(pin => pin.endpoint));
        const markup = renderToStaticMarkup(createElement(FunctionalSymbol, {
          symbolId: definition.symbolId, x: 0, y: 0, schematicLayout: layout,
        }));
        expect(new Set(placed.map(pin => pin.x + "," + pin.y)).size).toBe(21);
        for (const pin of placed) {
          expect(pin.x % 20 === 0 && Math.abs(pin.y) === 60 && pin.vertical).toBe(true);
          expect(markup).toContain("M " + pin.x + " " + Math.sign(pin.y) * 35 + " V " + pin.y);
        }
      }
      if (layout === "grid-finder-relay" || layout === "grid-interface-relay") {
        expect(placed.map(pin => pin.endpoint)).toEqual(anchors.map(pin => pin.endpoint));
        const markup = renderToStaticMarkup(createElement(FunctionalSymbol, {
          symbolId: definition.symbolId, x: 0, y: 0, schematicLayout: layout,
        }));
        for (const pin of placed) {
          expect(pin.x % 20 === 0 && pin.y % 20 === 0).toBe(true);
          expect(markup).toContain('data-relay-lead="' + pin.endpoint.terminalId + '" d="M ' + pin.x + ' ' + pin.y + ' ');
        }
      }
      if (layout === "grid-four-wire-bridge") {
        expect(placed.map(pin => pin.endpoint)).toEqual(anchors.map(pin => pin.endpoint));
        expect(placed.map(({ x, y }) => [x, y])).toEqual([[-60, -40], [-60, 40], [60, 0], [-60, 0]]);
        const markup = renderToStaticMarkup(createElement(FunctionalSymbol, {
          symbolId: definition.symbolId, x: 0, y: 0, schematicLayout: layout,
        }));
        for (const pin of placed) {
          expect(markup).toContain('data-four-wire-bridge-lead="' + pin.endpoint.terminalId + '" d="M ' + pin.x + ' ' + pin.y + ' ');
        }
      }
      if (layout === "grid-window-ct") {
        expect(placed.map(pin => pin.endpoint)).toEqual(anchors.map(pin => pin.endpoint));
        expect(placed.map(({x, y}) => [x, y])).toEqual([[60, -60], [60, 60]]);
        const markup = renderToStaticMarkup(createElement(FunctionalSymbol, {
          symbolId: definition.symbolId, x: 0, y: 0, schematicLayout: layout,
        }));
        expect(markup).toContain('data-ct-lead="signal" d="M 60 -60 H 47 V -16"');
        expect(markup).toContain('data-ct-lead="return" d="M 60 60 H 47 V 16"');
      }
      if (layout === "grid-terminal-block") {
        expect(placed.map(pin => pin.endpoint)).toEqual(anchors.map(pin => pin.endpoint));
        const markup = renderToStaticMarkup(createElement(FunctionalSymbol, {
          symbolId: definition.symbolId, x: 0, y: 0, schematicLayout: layout,
        }));
        expect(placed.every(pin => pin.x % 20 === 0 && pin.y % 20 === 0)).toBe(true);
        if (definition.symbolId === "terminal-m12-male-5") {
          for (const pin of placed) {
            expect(markup).toContain('data-connector-pin="' + pin.endpoint.terminalId + '" cx="' + pin.x + '" cy="' + pin.y + '"');
          }
        } else {
          expect(markup).toContain("M -60 -20 h 120");
          expect(markup).toContain("M -60 20 h 120");
        }
      }
      if (layout === "grid-temperature-probe") {
        expect(placed.map(pin => pin.endpoint)).toEqual(anchors.map(pin => pin.endpoint));
        expect(placed.map(({ x, y }) => [x, y])).toEqual([[-60, 0], [60, 0]]);
        const markup = renderToStaticMarkup(createElement(FunctionalSymbol, {
          symbolId: definition.symbolId, x: 0, y: 0, schematicLayout: layout,
        }));
        expect(markup).toContain("M -60 0 H");
        expect(markup).toContain('H 60');
      }
      if (layout === "grid-transformer") {
        expect(placed.map(pin => pin.endpoint)).toEqual(anchors.map(pin => pin.endpoint));
        expect(placed.map(({ x, y }) => [x, y])).toEqual([[-60, -20], [-60, 20], [60, -20], [60, 20]]);
        const markup = renderToStaticMarkup(createElement(FunctionalSymbol, {
          symbolId: definition.symbolId, x: 0, y: 0, schematicLayout: layout,
        }));
        for (const sign of [-1, 1]) {
          expect(markup).toContain("M " + sign * 60 + " -20 H " + sign * 25);
          expect(markup).toContain("V 20 H " + sign * 60);
        }
      }
      if (layout === "grid-hydraulic") {
        expect(placed.map(pin => pin.endpoint)).toEqual(anchors.map(pin => pin.endpoint));
        const markup = renderToStaticMarkup(createElement(FunctionalSymbol, {
          symbolId: definition.symbolId, x: 0, y: 0, schematicLayout: layout,
        }));
        for (const pin of placed) {
          expect(pin.x % 20 === 0 && pin.y % 20 === 0).toBe(true);
          expect(markup).toContain("M " + pin.x + " " + pin.y + " ");
        }
      }
      if (layout === "grid-servo") {
        expect(placed.map(pin => pin.endpoint)).toEqual(anchors.map(pin => pin.endpoint));
        const markup = renderToStaticMarkup(createElement(FunctionalSymbol, {
          symbolId: definition.symbolId, x: 0, y: 0, schematicLayout: layout,
        }));
        expect(new Set(placed.map(pin => pin.x + "," + pin.y)).size).toBe(11);
        for (const pin of placed) {
          expect(pin.x % 20 === 0 && pin.y % 20 === 0).toBe(true);
          expect(markup).toContain('data-servo-lead="' + pin.endpoint.terminalId + '" d="M ' + pin.x + ' ' + pin.y + ' ');
        }
      }
      if (layout === "grid-wired-motor") {
        expect(placed.map(pin => pin.endpoint)).toEqual(anchors.map(pin => pin.endpoint));
        const markup = renderToStaticMarkup(createElement(FunctionalSymbol, {
          symbolId: definition.symbolId, x: 0, y: 0, schematicLayout: layout,
        }));
        for (const pin of placed) {
          expect(pin.x % 20 === 0 && pin.y % 20 === 0).toBe(true);
          expect(markup).toContain('data-wired-motor-lead="' + pin.endpoint.terminalId + '" d="M ' + pin.x + ' ' + pin.y + ' ');
        }
      }
      if (layout === "grid-proximity") {
        expect(placed.map(pin => pin.endpoint)).toEqual(anchors.map(pin => pin.endpoint));
        const markup = renderToStaticMarkup(createElement(FunctionalSymbol, {
          symbolId: definition.symbolId, x: 0, y: 0, schematicLayout: layout,
        }));
        for (const pin of placed) {
          expect(pin.x % 20 === 0 && pin.y % 20 === 0).toBe(true);
          expect(markup).toContain('data-proximity-lead="' + pin.endpoint.terminalId + '" d="M ' + pin.x + ' ' + pin.y + ' ');
        }
      }
      if (layout === "grid-powered-sensor") {
        expect(placed.map(pin => pin.endpoint)).toEqual(anchors.map(pin => pin.endpoint));
        expect(placed.map(({ x, y }) => [x, y])).toEqual([[-60, -20], [60, 0], [-60, 20]]);
        const gridMarkup = renderToStaticMarkup(createElement(FunctionalSymbol, {
          symbolId: definition.symbolId, x: 0, y: 0, schematicLayout: layout,
        }));
        expect(gridMarkup).toContain('data-sensor-lead="supply" d="M -60 -20 H -30"');
        expect(gridMarkup).toContain('data-sensor-lead="signal" d="M 60 0 H 30"');
        expect(gridMarkup).toContain('data-sensor-lead="common" d="M -60 20 H -30"');
      }
      if (layout === "grid-induction-motor" || layout === "grid-control-supply") {
        expect(placed.map(pin => pin.endpoint)).toEqual(anchors.map(pin => pin.endpoint));
        const isMotor = layout === "grid-induction-motor";
        expect(placed.map(({ x, y }) => [x, y])).toEqual(isMotor
          ? [[-40, -40], [0, -40], [40, -40], [60, 0]] : [[60, -60], [60, 60]]);
        const markup = renderToStaticMarkup(createElement(FunctionalSymbol, {
          symbolId: definition.symbolId, x: 0, y: 0, schematicLayout: layout,
        }));
        for (const pin of placed) {
          expect(markup).toContain((isMotor ? 'data-motor-lead="' : 'data-ac-supply-lead="')
            + pin.endpoint.terminalId + '" d="M ' + pin.x + ' ' + pin.y + ' ');
        }
      }
      if (layout === "grid-signal-converter") {
        expect(placed.map(pin => pin.endpoint)).toEqual(anchors.map(pin => pin.endpoint));
        expect(placed.map(({ x, y }) => [x, y])).toEqual([[-60, 0], [60, 0], [0, 40]]);
        const gridMarkup = renderToStaticMarkup(createElement(FunctionalSymbol, {
          symbolId: definition.symbolId, x: 0, y: 0, schematicLayout: layout,
        }));
        expect(gridMarkup).toMatch(/data-signal-converter-leads="" d="M -60 0 H -(24|33) M (24|33) 0 H 60 M 0 16 V 40"/);
      }
      if (layout === "grid-logic-control") {
        expect(placed.map(pin => pin.endpoint)).toEqual(anchors.map(pin => pin.endpoint));
        expect(placed.map(({ x, y }) => [x, y])).toEqual([[-60, 0], [60, 0], [0, 40]]);
        const gridMarkup = renderToStaticMarkup(createElement(FunctionalSymbol, {
          symbolId: definition.symbolId, x: 0, y: 0, schematicLayout: layout,
        }));
        expect(gridMarkup).toContain('d="M -60 0 H -16 M 16 0 H 60 M 0 40 V 18"');
      }
      if (layout === "grid-logic-block") {
        expect(placed.map(pin => pin.endpoint)).toEqual(anchors.map(pin => pin.endpoint));
        expect(placed.map(({ x, y }) => [x, y])).toEqual([[-60, -20], [-60, 20], [60, 0], [0, 40]]);
        const gridMarkup = renderToStaticMarkup(createElement(FunctionalSymbol, {
          symbolId: definition.symbolId, x: 0, y: 0, schematicLayout: layout,
        }));
        expect(gridMarkup).toContain('data-logic-grid-leads="" d="M -60 -20 H -24 M -60 20 H -24');
        expect(gridMarkup).toContain("H 60 M 0 27 V 40");
      }
      if (supportsGridBreakerLayout(definition.symbolId)) {
        const gridPlaced = terminalAnchors({ ...document, components: [{ ...component, schematicLayout: "grid-breaker" }] });
        expect(gridPlaced.map(pin => pin.endpoint)).toEqual(placed.map(pin => pin.endpoint));
        expect(gridPlaced.every(pin => pin.x % 20 === 0 && Math.abs(pin.y) === 40), definition.id).toBe(true);
        expect(new Set(gridPlaced.map(pin => `${pin.x},${pin.y}`)).size, definition.id).toBe(gridPlaced.length);
      }
    }
    const rotated = terminalAnchors({ ...document, components: [
      { ...component, x: 360, y: 420, size: 1.5, rotation: 90, mirrored: true },
    ] });
    if (rotated.length !== anchors.length || !rotated.every(({ endpoint, x, y }, index) => {
      const original = anchors[index];
      return endpoint.terminalId === original.endpoint.terminalId &&
        Math.abs(x - (360 - original.y * 1.5)) < 1e-8 &&
        Math.abs(y - (420 - original.x * 1.5)) < 1e-8;
    })) badTransforms.push(definition.id);
  }
  if (process.env.ADIGUN_CATALOG_AUDIT === "1") {
    console.table(Object.fromEntries(rows));
    console.log({ records: componentCatalog.length, selectable: selectable.size, fallback, badAnchors, badTransforms });
  }
  expect(new Set(componentCatalog.map(({ id }) => id)).size).toBe(componentCatalog.length);
  expect(fallback).toEqual([]);
  expect(badAnchors).toEqual([]);
  expect(badTransforms).toEqual([]);
});

it.each([
  "supply.control", "iec.dc-control-supply.01", "motor.three-phase",
  "sensor.flow-pulse", "sensor.level-4-20", "sensor.vibration",
  "signal.current-transmitter", "signal.resistance-transmitter",
  "omron.e2e-x5mb1d12-m1",
  "hvac.thermostat", "hvac.humidistat", "hvac.damper",
  "hvac.heater", "hvac.cooling-fan", "hvac.chiller",
  "panel.heater", "panel.cooling-fan",
  "panel.distribution-board",
  "panel.busbar-3p-n",
  "safety.light-curtain", "safety.pull-cord", "safety.zero-speed", "safety.earth-leakage",
  "safety.phase-failure",
  "safety.dual-relay", "iec.safety-relay.01",
  "renewable.charge-controller",
  "renewable.solar-panel-dc", "renewable.battery-bank-dc",
  "renewable.inverter-single-phase",
  "renewable.grid-tie-two-pole",
  ...componentCatalog.filter(({ symbolId }) => /^vfd(?:-|$)/.test(symbolId)).map(({ id }) => id),
  ...componentCatalog.filter(({ symbolId }) => /^timer(?:-|$)/.test(symbolId)).map(({ id }) => id),
  ...componentCatalog.filter(({ symbolId }) => /^terminal-\d+$/.test(symbolId)).map(({ id }) => id),
  ...componentCatalog.filter(({ symbolId }) => /^relay(?:-|$)/.test(symbolId)).map(({ id }) => id),
])("aligns the rendered terminal leads with the editor anchors for %s", (definitionId) => {
  const definition = catalogById.get(definitionId)!;
  const component = { id: "sample", definitionId, reference: "X1", x: 280, y: 350, rotation: 0 as const, properties: definition.propertiesSchema };
  const document: CircuitDocument = { id: "lead-audit", name: "Lead audit", description: "", revision: 1, components: [component], wires: [] };
  const markup = renderToStaticMarkup(createElement(FunctionalSymbol, {
    symbolId: definition.symbolId, x: component.x, y: component.y, properties: component.properties,
  }));
  const leads = new Map([...markup.matchAll(/data-[\w-]+-lead="([^"]+)" d="M ([\d.-]+) ([\d.-]+)/g)]
    .map(([, id, x, y]) => [id, [Number(x), Number(y)]]));
  const anchors = terminalAnchors(document);
  expect(leads.size).toBe(anchors.length);
  for (const { endpoint, x, y } of anchors) expect(leads.get(endpoint.terminalId)).toEqual([x, y]);
});

it.each(componentCatalog.filter(({ symbolId }) => /^transformer(?:-|$)/.test(symbolId)).map(({ id }) => id))(
  "aligns both winding endpoints for %s", (definitionId) => {
    const definition = catalogById.get(definitionId)!;
    const component = { id: "sample", definitionId, reference: "T1", x: 280, y: 350, rotation: 0 as const, properties: definition.propertiesSchema };
    const document: CircuitDocument = { id: "winding-audit", name: "Winding audit", description: "", revision: 1, components: [component], wires: [] };
    const markup = renderToStaticMarkup(createElement(FunctionalSymbol, {
      symbolId: definition.symbolId, x: component.x, y: component.y, properties: component.properties,
    }));
    const endpoints = new Map([...markup.matchAll(/d="M ([\d.-]+) ([\d.-]+)[^"]+ V ([\d.-]+) H ([\d.-]+)" data-winding-start="([^"]+)" data-winding-end="([^"]+)"/g)]
      .flatMap(([, startX, startY, endY, endX, start, end]) => [[start, [Number(startX), Number(startY)]], [end, [Number(endX), Number(endY)]]] as const));
    const anchors = terminalAnchors(document);
    expect(endpoints.size).toBe(anchors.length);
    for (const { endpoint, x, y } of anchors) expect(endpoints.get(endpoint.terminalId)).toEqual([x, y]);
  },
);

it("aligns each selectable breaker and disconnector pole with its wiring anchors", () => {
  const pointKey = (x: number, y: number) => `${x},${y}`;
  const mismatches: string[] = [];
  for (const definition of componentLibraryCatalog.filter(({ symbolId }) => /^(breaker-|switch-disconnector-)/.test(symbolId))) {
    const document: CircuitDocument = {
      id: "breaker-audit", name: "Breaker audit", description: "", revision: 1, wires: [],
      components: [{ id: "breaker", definitionId: definition.id, reference: "Q1", x: 280, y: 350, rotation: 0, properties: definition.propertiesSchema }],
    };
    const rendered = renderToStaticMarkup(createElement(FunctionalSymbol, {
      symbolId: definition.symbolId, x: 280, y: 350, properties: definition.propertiesSchema,
    }));
    const poles = [...rendered.matchAll(/(?:data-pole="([^"]+)"><path data-breaker-contact|data-disconnector-contact)="" d="M ([\d.-]+) ([\d.-]+)[^"]+ M ([\d.-]+) [\d.-]+ V ([\d.-]+)"/g)];
    const endpoints = poles.flatMap(([, kind, upperX, upperY, lowerX, lowerY]) => [
      `${kind ?? "phase"}:${pointKey(+upperX, +upperY)}`, `${kind ?? "phase"}:${pointKey(+lowerX, +lowerY)}`,
    ]).sort();
    const neutralIds = new Set(definition.terminals.filter(({ label }) => /^(?:\d+\s*)?N$/.test(label)).map(({ id }) => id));
    const anchors = terminalAnchors(document).filter(({ power }) => power)
      .map(({ endpoint, x, y }) => {
        const kind = definition.symbolId.startsWith("switch-disconnector-") ? "phase" : neutralIds.has(endpoint.terminalId) ? "neutral" : "protected";
        return `${kind}:${pointKey(x, y)}`;
      }).sort();
    if (JSON.stringify(anchors) !== JSON.stringify(endpoints)) mismatches.push(definition.id);
  }
  expect(mismatches.length, mismatches.slice(0, 12).join(", ")).toBe(0);
});

it("connects hydraulic drafting ports independently of legacy electrical terminals", () => {
  const document: CircuitDocument = {
    id: "hydraulic-audit", name: "Hydraulic audit", description: "", revision: 1, wires: [],
    components: ["hydraulic.pump-ported", "hydraulic.cylinder-ported", "hydraulic.relief-valve-ported", "hydraulic.cylinder"].map((definitionId, index) => ({
      id: String(index), definitionId, reference: `H${index}`, x: index * 180, y: 0, rotation: 0, properties: {},
    })),
  };
  const outlet = { componentId: "0", terminalId: "pressure" };
  expect(canConnectTerminals(document, catalogById, outlet, { componentId: "1", terminalId: "cap" }).ok).toBe(true);
  expect(canConnectTerminals(document, catalogById, outlet, { componentId: "2", terminalId: "pressure" }).ok).toBe(true);
  const legacyTerminal = catalogById.get("hydraulic.cylinder")!.terminals[0];
  expect(canConnectTerminals(document, catalogById, outlet, { componentId: "3", terminalId: legacyTerminal.id }).reason).toMatch(/cannot be wired together/);
  expect(componentLibraryById.has("hydraulic.cylinder")).toBe(false);
});

it("searches 100,000 synthetic records and bounds the rendered category page", () => {
  const model = componentLibraryCatalog.find(({ id }) => id === "iec.motor-starter.01")!;
  const synthetic = Array.from({ length: 100_000 }, (_, n) => ({
    ...model, id: `synthetic-${n}`, name: `Synthetic contactor ${n}`, documentation: `Synthetic order CAT-${n}-END`,
  }));
  const start = performance.now();
  const search = indexComponentCatalog(synthetic);
  const indexed = performance.now();
  expect(search("cat-99999-end").map(({ id }) => id)).toEqual(["synthetic-99999"]);
  const end = performance.now();
  const markup = renderToStaticMarkup(createElement(CatalogTree, { definitions: search(""), selectedId: "synthetic-0", searching: false, onSelect: () => {} }));
  expect((markup.match(/draggable="true"/g) ?? []).length).toBe(CATALOG_CATEGORY_PAGE_SIZE);
  expect(markup).toContain("1 / 2500");
  expect(indexComponentCatalog(componentLibraryCatalog)("3RT2025-1BB40").some(({ id }) => id === model.id)).toBe(true);
  if (process.env.ADIGUN_CATALOG_AUDIT === "1") console.log({ indexMs: Math.round(indexed - start), exactQueryMs: Math.round(end - indexed), pageRenderMs: Math.round(performance.now() - end) });
});

it("draws protected poles separately and leaves the switched neutral unprotected", () => {
  const render = (symbolId: string, properties: Record<string, string | boolean>) =>
    renderToStaticMarkup(createElement(FunctionalSymbol, { symbolId, properties, x: 0, y: 0 }));
  const breaker = render("breaker-acti9-3p", { closed: false });
  expect(breaker.match(/data-pole="protected"/g)).toHaveLength(3);
  expect(breaker).toContain("data-mechanical-link");
  expect(breaker).not.toContain("<rect");
  expect(render("breaker-acti9-2pn", { neutralSide: "left" })).toMatch(/data-pole="neutral"[\s\S]*data-pole="protected"/);
  expect(render("breaker-acti9-2pn", { neutralSide: "right" })).toMatch(/data-pole="protected"[\s\S]*data-pole="neutral"/);
  const isolator = render("switch-disconnector-1p", { closed: true });
  expect(isolator).toContain("1-pole switch-disconnector, closed");
  expect(isolator).not.toContain("data-mechanical-link");
  expect(isolator).not.toContain("data-pole");
});
