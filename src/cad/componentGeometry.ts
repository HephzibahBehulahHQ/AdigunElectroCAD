import { sm1223DefinitionId, sm1223SymbolId, sm1223GridPosition } from "../catalog/siemensSm1223";
import { catalogById } from "../catalog/dolCatalog";
import { gridBreakerLeadReach, gridBreakerPolePitch, isSinglePoleSwitchingSymbol, numberedBreakerPoleOffset, supportsGridBreakerLayout } from "../catalog/numberedBreakerPoles";
import { loadCellBridgeGridLeads } from "../catalog/hbkLoadCellCatalog";
import { encoderGridTerminalPosition } from "../catalog/omronEncoderCatalog";
import { festoValveGridLeads } from "../catalog/festoValveCatalog";
import type { ComponentInstance, ElectricalComponentDefinition, TerminalDefinition } from "../types/electrical";

export const panelMeterBodyRadius = 22;

export function gridVfdPin(id: string) {
  const legacy = powerTerminalOffset("catalog-variable-frequency-drive", id);
  if (!legacy) return undefined;
  return id === "pe" ? { x: 0, y: 40 } : { x: Math.sign(legacy.x) * 60, y: legacy.y };
}

export function gridPilzRelayPin(id: string) {
  if (id === "a1" || id === "a2") return { x: id === "a1" ? -20 : 20, y: -100 };
  const input = ["s11", "s52", "s21", "s22", "s12", "s34"].indexOf(id);
  if (input >= 0) return { x: -80, y: [-60, -40, -20, 20, 40, 60][input] };
  const output = ["13", "14", "23", "24", "33", "34", "41", "42"].indexOf(id);
  if (output >= 0) return { x: 80, y: [-80, -60, -40, -20, 20, 40, 60, 80][output] };
}

export const gridStarterPoleXs = [-40, 0, 40] as const;
export const gridStarterMainReach = 40;
export const gridStarterCoilOffset = 20;
export const gridStarterCoilY = -60;
export const gridStarterAuxReach = 60;
export const gridStarterAuxPitch = 20;

export const gridDcSupplyPins: Readonly<Record<string, { x: number; y: number }>> = {
  "line-in": { x: -60, y: -20 }, "neutral-in": { x: -60, y: 0 }, pe: { x: -60, y: 20 },
  "plus-out": { x: 60, y: -20 }, "zero-out": { x: 60, y: 0 }, "zero-out-2": { x: 60, y: 20 },
};

export const gridSolenoidPins = { a1: { x: -60, y: -60 }, a2: { x: -60, y: 60 } };

export const gridTimerPins = {
  a1: { x: -60, y: -20 }, a2: { x: -60, y: 20 },
  "15": { x: 0, y: 40 }, "16": { x: 60, y: -20 }, "18": { x: 60, y: 20 },
};

export const gridPlcDigitalIoPins = {
  "in-0": { x: -60, y: -40 }, "in-1": { x: -60, y: -20 },
  "ai-0": { x: -60, y: 20 }, "ai-1": { x: -60, y: 40 },
  "out-0": { x: 60, y: -20 }, "out-1": { x: 60, y: 0 },
  common: { x: 0, y: 60 },
};

export const gridFinderRelayPins = {
  a1: { x: -60, y: -20 }, a2: { x: -60, y: 20 },
  "11": { x: 20, y: -40 }, "12": { x: 0, y: 40 }, "14": { x: 40, y: 40 },
};

export function gridInterfaceRelayPin(id: string) {
  if (id === "a1" || id === "a2") return gridFinderRelayPins[id];
  const contact = /^([1-3])([124])$/.exec(id);
  if (!contact) return undefined;
  const pin = gridFinderRelayPins[`1${contact[2]}` as "11" | "12" | "14"];
  return { x: pin.x + (Number(contact[1]) - 1) * 60, y: pin.y };
}

export const gridFourWireBridgePins = {
  "exc-plus": { x: -60, y: -40 }, "exc-minus": { x: -60, y: 40 },
  signal: { x: 60, y: 0 }, "signal-minus": { x: -60, y: 0 },
};

export const gridWindowCtTerminalOffset = 60;

export const gridM12PinOffset = 20;
export const gridFeedThroughReach = 60;
export const gridDoubleLevelReach = 60;
export const gridDoubleLevelOffset = 20;

export const gridSelectorSwitchReach = 60;

export const gridIndicatorLampReach = 60;

export const gridTemperatureProbeReach = 60;

export const gridTransformerReach = 60;
export const gridTransformerTerminalOffset = 20;

export const gridHydraulicPortReach = 60;
export const gridHydraulicCylinderPortY = -40;

export const gridServoMotorPins = { u: -40, v: -20, w: 20, pe: 40 };
export const gridServoEncoderPins = ["enc-1", "enc-2", "enc-4", "enc-5", "enc-7", "enc-8", "enc-9"] as const;
export const gridServoEncoderPitch = 20;

export function wiredMotorGridPin(position: { x: number; y: number }) {
  return { x: Math.sign(position.x) * 60, y: Math.round(position.y / 20) * 20 };
}

export const gridMotorWindingXs = [-40, 0, 40] as const;
export const gridMotorWindingReach = 40;
export const gridMotorEarthX = -60;
export const gridInductionMotorPins = { u1: { x: -40, y: -40 }, v1: { x: 0, y: -40 }, w1: { x: 40, y: -40 }, pe: { x: 60, y: 0 } };
export const gridThreePhaseLoadPins = { l1: gridInductionMotorPins.u1, l2: gridInductionMotorPins.v1, l3: gridInductionMotorPins.w1, pe: gridInductionMotorPins.pe };
export const gridControlSupplyPins = { line: { x: 60, y: -60 }, neutral: { x: 60, y: 60 } };
export const gridSupplyPhasePitch = 40;
export const gridSupplyPhaseReach = 40;
export const gridSupplyEarthX = 60;

export function defaultSchematicLayout({ symbolId, simulationModelId }: Pick<ElectricalComponentDefinition, "symbolId" | "simulationModelId">): ComponentInstance["schematicLayout"] {
  if (/^hydraulic-(?:pump|cylinder|relief)-ported$/.test(symbolId)) return "grid-hydraulic";
  if (symbolId === "motor-sureservo2-absolute") return "grid-servo";
  if (/^motor-(?:bodine-psc|bodine-pmdc|stepper-bipolar)$/.test(symbolId)) return "grid-wired-motor";
  if (simulationModelId === "catalog-control-transformer") return "grid-transformer";
  if (symbolId === "terminal-m12-male-5" || symbolId === "terminal-double-level") return "grid-terminal-block";
  if (symbolId === "sensor-ct-window") return "grid-window-ct";
  if (symbolId === "relay-finder-3851") return "grid-finder-relay";
  if (simulationModelId === "catalog-interface-relay") return "grid-interface-relay";
  if (symbolId === sm1223SymbolId) return "grid-sm1223";
  if (simulationModelId === "catalog-fuse-switch") return "grid-fuse";
  if (simulationModelId === "catalog-selector-switch") return "grid-selector-switch";
  if (simulationModelId === "catalog-plc-digital-io") return "grid-plc-digital-io";
  if (simulationModelId === "catalog-on-delay-timer") return "grid-timer";
  if (simulationModelId === "catalog-feed-through-terminal") return "grid-feed-through";
  if (simulationModelId === "catalog-panel-meter") return "grid-panel-meter";
  if (simulationModelId === "catalog-variable-frequency-drive") return "grid-vfd";
  if (simulationModelId === "catalog-solenoid-actuator") return "grid-solenoid";
  if (simulationModelId === "catalog-dc-control-supply") return "grid-dc-supply";
  if (simulationModelId === "catalog-motor-starter") return "grid-motor-starter";
  if (simulationModelId === "catalog-safety-relay") return "grid-pilz-relay";
  if (symbolId === "user-indicator-lamp") return "grid-indicator-lamp";
  if (symbolId === "motor-3p" || simulationModelId === "catalog-induction-motor") return "grid-induction-motor";
  if (symbolId === "control-supply") return "grid-control-supply";
  if (simulationModelId === "six-terminal-windings") return "grid-six-lead-motor";
  if (supportsGridBreakerLayout(symbolId)) return "grid-breaker";
  if (symbolId === "breaker-3p" || /^breaker-\d+$/.test(symbolId)) return "grid-standard-breaker";
  if (/^signal-(?:adc|dac|current-transmitter|resistance-transmitter)$/.test(symbolId)) return "grid-signal-converter";
  if (/^sensor-(?:pt100|thermocouple)-two-lead$/.test(symbolId)) return "grid-temperature-probe";
  if (/^sensor(?:-omron-e2e-m12|-\d+)?$/.test(symbolId)) return "grid-proximity";
  if (/^sensor-(?:flow|level|vibration|encoder)$/.test(symbolId)) return "grid-powered-sensor";
  if (symbolId === "sensor-load-cell-four-wire") return "grid-four-wire-bridge";
  if (symbolId === "sensor-load-cell-bridge") return "grid-load-cell";
  if (symbolId === "sensor-encoder-abc" || symbolId === "sensor-encoder-differential") return "grid-encoder";
  if (/^(?:hvac-(?:heater|fan|chiller)|panel-(?:heater|fan))$/.test(symbolId)) return "grid-climate-power";
  if (symbolId === "cable-multicore" || symbolId === "cable-armored") return "grid-cable-power";
  if (symbolId === "cable-shielded") return "grid-cable-shielded";
  if (symbolId === "solar-panel-dc" || symbolId === "solar-battery-dc") return "grid-renewable-dc";
  if (symbolId === "solar-inverter-single-phase" || symbolId === "solar-grid-tie-two-pole") return "grid-renewable-ac";
  if (symbolId === "panel-busbar-3p-n") return "grid-busbar";
  if (symbolId === "solar-controller") return "grid-charge-controller";
  if (symbolId === "panel-door-interlock" || symbolId === "panel-stack-light") return "grid-panel-control";
  if (symbolId === "panel-distribution") return "grid-distribution-board";
  if (symbolId === "safety-dual-relay") return "grid-dual-monitoring";
  if (symbolId === "safety-phase-failure") return "grid-phase-monitor";
  if (/^safety-(?:light-curtain|pull-cord|zero-speed|earth-leakage)$/.test(symbolId)) return "grid-monitoring";
  if (/^hvac-(?:thermostat|humidistat|damper)$/.test(symbolId)) return "grid-hvac-control";
  if (symbolId === "pneumatic-compressor") return "grid-compressor";
  if (symbolId === "pneumatic-frl") return "grid-pneumatic-control";
  if (/^pneumatic-(?:valve-(?:5-2|3-2)|cylinder-(?:single|double))$/.test(symbolId)) return "grid-pneumatic-control";
  if (symbolId.startsWith("pneumatic-vovg-")) return "grid-vovg";
  if (symbolId === "contactor-3p") return "grid-contactor";
  if (symbolId === "overload-3p") return "grid-overload";
  if (simulationModelId === "three-phase-source-v1" || simulationModelId === "catalog-ac-supply") return "grid-three-phase-supply";
  if (/^logic-(?:no|nc|coil|set|reset|edge-positive|edge-negative)$/.test(symbolId)) return "grid-logic-control";
  if (/^logic-(?:and|or|not|nand|nor|xor|comparator-.*|math-.*)$/.test(symbolId)) return "grid-logic-block";
}

export function gridPneumaticControlPins(symbolId: string) {
  const cylinder = symbolId.startsWith("pneumatic-cylinder-");
  const dual = symbolId.endsWith("-5-2") || symbolId.endsWith("-double");
  return {
    ...(dual ? { "in-a": { x: -60, y: -20 }, "in-b": { x: -60, y: cylinder ? 0 : 20 } }
      : { in: { x: -60, y: cylinder ? -20 : 0 } }),
    ...(cylinder ? { motion: { x: -60, y: 20 } } : {}),
    out: { x: 60, y: 0 }, common: { x: 0, y: 40 },
  };
}

export const gridDualMonitoringPins = { "in-a": { x: -60, y: -20 }, "in-b": { x: -60, y: 0 }, reset: { x: -60, y: 20 }, out: { x: 60, y: 0 }, common: { x: 0, y: 40 } };

const upperLeft = { x: -60, y: -20 };
const lowerLeft = { x: -60, y: 20 };
const upperRight = { x: 60, y: -20 };
const lowerRight = { x: 60, y: 20 };

export const gridRenewableAcPins: Readonly<Record<string, { x: number; y: number }>> = {
  "dc-positive": upperLeft, "dc-negative": lowerLeft, "ac-line": upperRight, "ac-neutral": lowerRight,
  "source-line": upperLeft, "source-neutral": lowerLeft, "grid-line": upperRight, "grid-neutral": lowerRight,
  pe: { x: 0, y: 40 },
};

export const gridRenewableDcPins = { "dc-positive": { x: -60, y: 0 }, "dc-negative": { x: 60, y: 0 }, pe: { x: 0, y: 40 } };

export function gridBusbarPin(id: string) {
  const match = /^(l1|l2|l3|n)-(left|right)$/.exec(id);
  if (!match) return undefined;
  return { x: match[2] === "left" ? -60 : 60, y: -40 + ["l1", "l2", "l3", "n"].indexOf(match[1]) * 20 };
}

export const gridPoweredSensorPins = { supply: { x: -60, y: -20 }, signal: { x: 60, y: 0 }, common: { x: -60, y: 20 } };

export const gridThreeTerminalControlPins = { in: { x: -60, y: 0 }, out: { x: 60, y: 0 }, common: { x: 0, y: 40 } };

export const gridLogicBlockPins = {
  "in-a": { x: -60, y: -20 }, "in-b": { x: -60, y: 20 }, out: { x: 60, y: 0 }, common: { x: 0, y: 40 },
};

export function gridContactorTerminalPosition(id: string) {
  const main = /^l([123])-(in|out)$/.exec(id);
  if (main) return { x: (Number(main[1]) - 2) * 40, y: main[2] === "in" ? -40 : 40 };
  const auxiliaries: Record<string, { x: number; y: number }> = {
    a1: { x: -60, y: -20 }, a2: { x: -60, y: 20 },
    "aux-13": { x: 60, y: -20 }, "aux-14": { x: 60, y: 20 },
    "aux-21": { x: 80, y: -20 }, "aux-22": { x: 80, y: 20 },
  };
  return auxiliaries[id];
}

export function schematicLayoutTerminalPosition(layout: ComponentInstance["schematicLayout"], definition: ElectricalComponentDefinition | undefined, terminal: TerminalDefinition, poles = 3) {
  if (!layout || !definition || layout !== defaultSchematicLayout(definition)) return undefined;
  const { symbolId } = definition;
  if (layout === "grid-compressor" || layout === "grid-climate-power" || layout === "grid-phase-monitor" || layout === "grid-distribution-board" || layout === "grid-cable-power") return gridThreePhaseLoadPins[terminal.id as keyof typeof gridThreePhaseLoadPins];
  if (layout === "grid-window-ct" && (terminal.id === "signal" || terminal.id === "return")) {
    return { x: gridWindowCtTerminalOffset, y: terminal.id === "signal" ? -gridWindowCtTerminalOffset : gridWindowCtTerminalOffset };
  }
  if (layout === "grid-feed-through" && (terminal.id === "1" || terminal.id === "2")) {
    return { x: terminal.id === "1" ? -gridFeedThroughReach : gridFeedThroughReach, y: 0 };
  }
  if (layout === "grid-terminal-block" && terminal.position) {
    const connector = symbolId === "terminal-m12-male-5";
    return {
      x: Math.sign(terminal.position.x) * (connector ? gridM12PinOffset : gridDoubleLevelReach),
      y: Math.sign(terminal.position.y) * (connector ? gridM12PinOffset : gridDoubleLevelOffset),
    };
  }
  if (layout === "grid-temperature-probe" && (terminal.id === "common" || terminal.id === "signal")) return { x: terminal.id === "common" ? -gridTemperatureProbeReach : gridTemperatureProbeReach, y: 0 };
  if (layout === "grid-transformer" && /^[ps][12]$/.test(terminal.id)) {
    return { x: terminal.id[0] === "p" ? -gridTransformerReach : gridTransformerReach,
      y: terminal.id[1] === "1" ? -gridTransformerTerminalOffset : gridTransformerTerminalOffset };
  }
  if (layout === "grid-hydraulic" && terminal.position) {
    return { x: Math.sign(terminal.position.x) * gridHydraulicPortReach,
      y: symbolId === "hydraulic-cylinder-ported" ? gridHydraulicCylinderPortY : 0 };
  }
  if (layout === "grid-servo") {
    const motorPin = gridServoMotorPins[terminal.id as keyof typeof gridServoMotorPins];
    if (motorPin !== undefined) return { x: -60, y: motorPin };
    const encoderIndex = gridServoEncoderPins.findIndex(id => id === terminal.id);
    if (encoderIndex >= 0) return { x: 60, y: (encoderIndex - 3) * gridServoEncoderPitch };
  }
  if (layout === "grid-wired-motor" && terminal.position) return wiredMotorGridPin(terminal.position);
  if (layout === "grid-renewable-ac") return gridRenewableAcPins[terminal.id];
  if (layout === "grid-busbar") return gridBusbarPin(terminal.id);
  if (layout === "grid-renewable-dc") return gridRenewableDcPins[terminal.id as keyof typeof gridRenewableDcPins];
  if (layout === "grid-induction-motor") return gridInductionMotorPins[terminal.id as keyof typeof gridInductionMotorPins];
  if (layout === "grid-control-supply") return gridControlSupplyPins[terminal.id as keyof typeof gridControlSupplyPins];
  if (layout === "grid-pneumatic-control") {
    const pins = gridPneumaticControlPins(symbolId);
    return pins[terminal.id as keyof typeof pins];
  }
  if (layout === "grid-dual-monitoring") return gridDualMonitoringPins[terminal.id as keyof typeof gridDualMonitoringPins];
  if (layout === "grid-powered-sensor" || layout === "grid-cable-shielded" || layout === "grid-proximity" || layout === "grid-panel-meter") return gridPoweredSensorPins[terminal.id as keyof typeof gridPoweredSensorPins];
  if (layout === "grid-logic-control" || layout === "grid-signal-converter" || layout === "grid-hvac-control" || layout === "grid-monitoring" || layout === "grid-charge-controller" || layout === "grid-panel-control") return gridThreeTerminalControlPins[terminal.id as keyof typeof gridThreeTerminalControlPins];
  if (layout === "grid-logic-block") return gridLogicBlockPins[terminal.id as keyof typeof gridLogicBlockPins];
  if (layout === "grid-three-phase-supply") {
    if (terminal.id === "pe") return { x: gridSupplyEarthX, y: 0 };
    const phase = /^l([123])(?:-out)?$/.exec(terminal.id);
    if (phase) return { x: (Number(phase[1]) - 2) * gridSupplyPhasePitch, y: symbolId === "supply-3p" ? -gridSupplyPhaseReach : gridSupplyPhaseReach };
    return undefined;
  }
  if (layout === "grid-fuse") {
    const phase = /^l([123])-(in|out)$/.exec(terminal.id);
    if (phase) return { x: (Number(phase[1]) - 2) * gridBreakerPolePitch, y: phase[2] === "in" ? -gridBreakerLeadReach : gridBreakerLeadReach };
  }
  if (layout === "grid-standard-breaker") {
    const phase = /^(l[123]|n)-(in|out)$/.exec(terminal.id);
    if (phase) {
      const index = phase[1] === "n" ? 3 : Number(phase[1][1]) - 1;
      return { x: numberedBreakerPoleOffset(poles === 4 ? 4 : 3, index, gridBreakerPolePitch), y: phase[2] === "in" ? -gridBreakerLeadReach : gridBreakerLeadReach };
    }
    if (terminal.id === "aux-closed") return { x: 80, y: 0 };
    return undefined;
  }
  if (layout === "grid-six-lead-motor") {
    if (terminal.id === "pe") return { x: gridMotorEarthX, y: 0 };
    const winding = /^([uvw])([12])$/.exec(terminal.id);
    if (winding) return { x: gridMotorWindingXs["uvw".indexOf(winding[1])], y: winding[2] === "1" ? -gridMotorWindingReach : gridMotorWindingReach };
    return undefined;
  }
  if (layout === "grid-contactor") return gridContactorTerminalPosition(terminal.id);
  if (layout === "grid-overload") {
    const main = /^(?:l([123])-in|t([123]))$/.exec(terminal.id);
    if (main) return { x: (Number(main[1] ?? main[2]) - 2) * 40, y: main[1] ? -40 : 40 };
    const aux = /^aux-(9[5-8])$/.exec(terminal.id);
    if (aux) {
      const number = Number(aux[1]);
      return { x: number <= 96 ? -60 : 60, y: number % 2 ? -20 : 20 };
    }
    return undefined;
  }
  if (layout === "grid-encoder") return encoderGridTerminalPosition(symbolId === "sensor-encoder-differential", terminal.id);
  if (layout === "grid-vovg") return festoValveGridLeads(symbolId === "pneumatic-vovg-five-way").find(lead => lead.id === terminal.id)?.to;
  if (layout === "grid-sm1223" && terminal.position) return sm1223GridPosition(terminal.position);
  if (layout === "grid-indicator-lamp" && (terminal.id === "t1" || terminal.id === "t2")) {
    return { x: terminal.id === "t1" ? -gridIndicatorLampReach : gridIndicatorLampReach, y: 0 };
  }
  if (layout === "grid-pilz-relay") return gridPilzRelayPin(terminal.id);
  if (layout === "grid-motor-starter") {
    const phase = /^l([123])-(in|out)$/.exec(terminal.id);
    if (phase) return { x: gridStarterPoleXs[Number(phase[1]) - 1], y: phase[2] === "in" ? -gridStarterMainReach : gridStarterMainReach };
    if (terminal.id === "a1" || terminal.id === "a2") return { x: terminal.id === "a1" ? -gridStarterCoilOffset : gridStarterCoilOffset, y: gridStarterCoilY };
    if (/^aux-(13|14|21|22)$/.test(terminal.id)) {
      return { x: terminal.id.startsWith("aux-1") ? -gridStarterAuxReach : gridStarterAuxReach,
        y: /[13]$/.test(terminal.id) ? -gridStarterAuxPitch : gridStarterAuxPitch };
    }
  }
  if (layout === "grid-dc-supply") return gridDcSupplyPins[terminal.id];
  if (layout === "grid-solenoid") return gridSolenoidPins[terminal.id as keyof typeof gridSolenoidPins];
  if (layout === "grid-vfd") return gridVfdPin(terminal.id);
  if (layout === "grid-timer") return gridTimerPins[terminal.id as keyof typeof gridTimerPins];
  if (layout === "grid-plc-digital-io") return gridPlcDigitalIoPins[terminal.id as keyof typeof gridPlcDigitalIoPins];
  if (layout === "grid-interface-relay") return gridInterfaceRelayPin(terminal.id);
  if (layout === "grid-selector-switch") {
    if (terminal.id === "13" || terminal.id === "21") return { x: -gridSelectorSwitchReach, y: 0 };
    if (terminal.id === "14" || terminal.id === "22") return { x: gridSelectorSwitchReach, y: 0 };
  }
  if (layout === "grid-finder-relay") return gridFinderRelayPins[terminal.id as keyof typeof gridFinderRelayPins];
  if (layout === "grid-four-wire-bridge") return gridFourWireBridgePins[terminal.id as keyof typeof gridFourWireBridgePins];
  if (layout === "grid-load-cell") return loadCellBridgeGridLeads.find(lead => lead.id === terminal.id)?.to;
  if (terminal.position) return { x: terminal.position.x * gridBreakerPolePitch / 24, y: Math.sign(terminal.position.y) * gridBreakerLeadReach };
}
const compactSchematicSymbols = new Set([
  "supply.control", "hydraulic.cylinder-ported", "sensor.window-current-transformer", "generic.iec.solenoid-actuator",
]);

export function maxSchematicSymbolSize(definitionId: string | undefined): number {
  if (definitionId && isSinglePoleSwitchingSymbol(catalogById.get(definitionId)?.symbolId)) return 120 / 54;
  return definitionId && compactSchematicSymbols.has(definitionId) ? 4 : 2;
}


/** Three-phase terminals run top to bottom; Boolean coil/position feedback stays at the sides. */
export function powerTerminalOffset(modelId: string, terminalId: string, poles = 3): { x: number; y: number } | undefined {
  if (!["catalog-ac-supply", "catalog-circuit-breaker", "catalog-fuse-switch", "catalog-variable-frequency-drive", "breaker-3p-v1", "catalog-motor-starter", "catalog-induction-motor", "three-phase-source-v1", "induction-motor-educational-v1", "thermal-overload-dol-v1", "contactor-dol-v1", "safety-phase-failure"].includes(modelId)) return undefined;
  if (modelId === "safety-phase-failure") {
    const phase = /^l([123])$/.exec(terminalId);
    if (phase) return { x: [-24, 0, 24][Number(phase[1]) - 1], y: -27 };
    if (terminalId === "pe") return { x: 47, y: 0 };
  }
  if (modelId === "three-phase-source-v1") {
    const sourcePhase = /^l([123])$/.exec(terminalId);
    if (sourcePhase) return { x: [-24, 0, 24][Number(sourcePhase[1]) - 1], y: -35 };
    if (terminalId === "pe") return { x: 47, y: 0 };
  }
  if (modelId === "catalog-ac-supply") {
    const sourcePhase = /^l([123])-out$/.exec(terminalId);
    if (sourcePhase) return { x: [-32, 0, 32][Number(sourcePhase[1]) - 1], y: 27 };
    if (terminalId === "pe") return { x: 47, y: 0 };
  }
  if (modelId === "catalog-motor-starter") {
    const phase = /^l([123])-(in|out)$/.exec(terminalId);
    if (phase) return { x: [-24, 0, 24][Number(phase[1]) - 1], y: phase[2] === "in" ? -27 : 27 };
    if (terminalId === "a1") return { x: -16, y: -47 };
    if (terminalId === "a2") return { x: 16, y: -47 };
    const auxiliary: Record<string, { x: number; y: number }> = { "aux-13": { x: -47, y: -12 }, "aux-14": { x: -47, y: 12 }, "aux-21": { x: 47, y: -12 }, "aux-22": { x: 47, y: 12 } };
    if (auxiliary[terminalId]) return auxiliary[terminalId];
  }
  if (modelId === "thermal-overload-dol-v1") {
    const input = /^l([123])-in$/.exec(terminalId);
    if (input) return { x: [-32, 0, 32][Number(input[1]) - 1], y: -27 };
    const output = /^t([123])$/.exec(terminalId);
    if (output) return { x: [-32, 0, 32][Number(output[1]) - 1], y: 27 };
    const auxiliary: Record<string, { x: number; y: number }> = {
      "aux-95": { x: -47, y: -12 }, "aux-96": { x: -47, y: 12 },
      "aux-97": { x: 47, y: -12 }, "aux-98": { x: 47, y: 12 },
    };
    if (auxiliary[terminalId]) return auxiliary[terminalId];
  }
  if (modelId === "catalog-variable-frequency-drive") {
    const input = /^l([123])-in$/.exec(terminalId);
    if (input) return { x: -47, y: [-20, 0, 20][Number(input[1]) - 1] };
    const output = { u1: -20, v1: 0, w1: 20 }[terminalId as "u1" | "v1" | "w1"];
    if (output !== undefined) return { x: 47, y: output };
    if (terminalId === "pe") return { x: 0, y: 35 };
  }
  const phase = /^l([123])-(in|out)$/.exec(terminalId);
  if (phase) return { x: modelId === "catalog-circuit-breaker" && poles === 4 ? [-36, -12, 12][Number(phase[1]) - 1] : [-32, 0, 32][Number(phase[1]) - 1], y: phase[2] === "in" ? -27 : 27 };
  const neutral = modelId === "catalog-circuit-breaker" && /^n-(in|out)$/.exec(terminalId);
  if (neutral) return { x: 36, y: terminalId === "n-in" ? -27 : 27 };
  const auxiliary = modelId === "catalog-motor-starter" ? /^aux-([1-4])([34])$/.exec(terminalId) : null;
  if (auxiliary) return { x: 47, y: -30 + ((Number(auxiliary[1]) - 1) * 2 + (auxiliary[2] === "4" ? 1 : 0)) * 8 };
  const motor = ["u1", "v1", "w1"].indexOf(terminalId);
  if (motor >= 0) return { x: [-24, 0, 24][motor], y: modelId === "induction-motor-educational-v1" ? -35 : -27 };
  if (modelId === "induction-motor-educational-v1" && terminalId === "pe") return { x: 47, y: 0 };
  const overload = /^t([123])$/.exec(terminalId);
  if (overload) return { x: [-32, 0, 32][Number(overload[1]) - 1], y: 27 };
  if (terminalId === "a1" || terminalId === "a2") return { x: -47, y: terminalId === "a1" ? -12 : 12 };
  if (modelId === "contactor-dol-v1" && ["aux-13", "aux-14"].includes(terminalId)) return { x: 47, y: terminalId === "aux-13" ? -12 : 12 };
  if (modelId === "contactor-dol-v1" && ["aux-21", "aux-22"].includes(terminalId)) return { x: 47, y: terminalId === "aux-21" ? -24 : 24 };
  if (terminalId === "aux-closed" || terminalId === "aux-96" || terminalId === "pe") return { x: 47, y: 0 };
  if (terminalId === "aux-95") return { x: -47, y: 0 };
  return undefined;
}

/** Keep supported command wires outside the symbol body; COM is a distinct lower anchor. */
export function controlTerminalOffset(modelId: string, terminalId: string): { x: number; y: number } | undefined {
  if (["hvac-heater", "hvac-cooling-fan", "hvac-chiller", "panel-heater", "panel-cooling-fan", "panel-distribution-board"].includes(modelId)) {
    if (terminalId === "l1") return { x: -47, y: -18 };
    if (terminalId === "l2") return { x: 47, y: -18 };
    if (terminalId === "l3") return { x: -47, y: -6 };
    if (terminalId === "pe") return { x: 47, y: -6 };
  }
  if (modelId === "indicator-lamp-v1" || modelId === "user-drawn-symbol") {
    if (terminalId === "t1") return { x: -32, y: -13 };
    if (terminalId === "t2") return { x: 32, y: -13 };
    const pin = /^t([3-8])$/.exec(terminalId);
    if (pin) {
      const index = Number(pin[1]) - 3;
      return { x: index % 2 ? 32 : -32, y: index < 2 ? -25 : index < 4 ? -1 : 11 };
    }
  }
  if (modelId === "catalog-dc-control-supply") {
    const offsets: Record<string, { x: number; y: number }> = { "line-in": { x: -47, y: -12 }, "neutral-in": { x: -47, y: 12 }, "plus-out": { x: 47, y: -12 }, "zero-out": { x: 47, y: 12 } };
    return offsets[terminalId];
  }
  if (modelId === "control-supply-v1") return { x: 47, y: terminalId === "line" ? -12 : 12 };
  if (modelId === "pushbutton-start-v1" || modelId === "pushbutton-stop-v1") return { x: ["13", "21"].includes(terminalId) ? -47 : 47, y: 0 };
  if (modelId === "catalog-circuit-breaker" && terminalId === "aux-closed") return { x: 47, y: 0 };
  if (modelId === "catalog-interface-relay") {
    if (terminalId === "a1" || terminalId === "a2") return { x: -47, y: terminalId === "a1" ? -12 : 12 };
    const contact = /^([1-3])([124])$/.exec(terminalId);
    if (contact) {
      const column = [-30, 0, 30][Number(contact[1]) - 1];
      const terminal = contact[2];
      return { x: column + (terminal === "2" ? -8 : terminal === "4" ? 8 : 0), y: terminal === "1" ? -27 : 27 };
    }
  }
  if (modelId === "safety-dual-relay") {
    const offsets: Record<string, { x: number; y: number }> = {
      "in-a": { x: -47, y: -28 }, "in-b": { x: -47, y: -10 }, reset: { x: -47, y: 8 },
      out: { x: 47, y: -10 }, common: { x: 0, y: 25 },
    };
    return offsets[terminalId];
  }
  if (modelId === "catalog-safety-relay") {
    if (terminalId === "a1") return { x: -24, y: -56 };
    if (terminalId === "a2") return { x: 24, y: -56 };
    const inputY: Record<string, number> = { s11: -35, s52: -21, s21: -7, s22: 7, s12: 21, s34: 35 };
    if (inputY[terminalId] !== undefined) return { x: -74, y: inputY[terminalId] };
    const outputIndex = ["13", "14", "23", "24", "33", "34", "41", "42"].indexOf(terminalId);
    if (outputIndex >= 0) return { x: 74, y: -42 + outputIndex * 12 };
  }
  if (modelId === "catalog-control-transformer") {
    if (terminalId === "p1") return { x: -47, y: -12 };
    if (terminalId === "p2") return { x: -47, y: 12 };
    if (terminalId === "s1") return { x: 47, y: -12 };
    if (terminalId === "s2") return { x: 47, y: 12 };
  }
  if (modelId === "catalog-on-delay-timer") {
    if (terminalId === "a1" || terminalId === "a2") return { x: -47, y: terminalId === "a1" ? -12 : 12 };
    if (terminalId === "16") return { x: 47, y: -12 };
    if (terminalId === "18") return { x: 47, y: 12 };
    if (terminalId === "15") return { x: 0, y: 27 };
  }
  if (modelId === "catalog-solenoid-actuator") {
    if (terminalId === "a1") return { x: -47, y: -12 };
    if (terminalId === "a2") return { x: -47, y: 12 };
  }
  if (modelId === "catalog-feed-through-terminal") {
    if (terminalId === "1") return { x: -47, y: 0 };
    if (terminalId === "2") return { x: 47, y: 0 };
  }
  if (modelId === "catalog-selector-switch") {
    if (terminalId === "13" || terminalId === "21") return { x: -47, y: 0 };
    if (terminalId === "14" || terminalId === "22") return { x: 47, y: 0 };
  }
  if (modelId === "sensor-current-transformer" && terminalId === "signal") return { x: 47, y: 0 };
  if (modelId === "sensor-flow" || modelId === "sensor-level-4-20" || modelId === "sensor-vibration") {
    if (terminalId === "supply") return { x: -47, y: -18 };
    if (terminalId === "signal") return { x: 47, y: -18 };
    if (terminalId === "common") return { x: -47, y: -6 };
  }
  if (modelId === "catalog-panel-meter") {
    if (terminalId === "supply") return { x: -47, y: -14 };
    if (terminalId === "common") return { x: -47, y: 14 };
    if (terminalId === "signal") return { x: 47, y: 0 };
  }
  if (modelId === "signal-adc" || modelId === "signal-dac" || modelId === "signal-current-transmitter" || modelId === "signal-resistance-transmitter") {
    if (terminalId === "in") return { x: -47, y: -18 };
    if (terminalId === "out") return { x: 47, y: -18 };
    if (terminalId === "common") return { x: -47, y: -6 };
  }
  if (modelId === "catalog-plc-digital-io") {
    if (terminalId === "in-0") return { x: -47, y: -22 };
    if (terminalId === "in-1") return { x: -47, y: -7 };
    if (terminalId === "ai-0") return { x: -47, y: 8 };
    if (terminalId === "ai-1") return { x: -47, y: 23 };
    if (terminalId === "out-0") return { x: 47, y: -12 };
    if (terminalId === "out-1") return { x: 47, y: 7 };
    if (terminalId === "common") return { x: 47, y: 25 };
  }
  if (modelId === "catalog-proximity-sensor") {
    if (terminalId === "supply") return { x: -47, y: -14 };
    if (terminalId === "signal") return { x: 47, y: 0 };
    if (terminalId === "common") return { x: -47, y: 14 };
  }
  if (["hvac-thermostat", "hvac-humidistat", "hvac-damper", "renewable-charge-controller", "safety-light-curtain", "safety-pull-cord", "safety-zero-speed", "safety-earth-leakage"].includes(modelId)) {
    if (terminalId === "in") return { x: -47, y: -18 };
    if (terminalId === "out") return { x: 47, y: -18 };
    if (terminalId === "common") return { x: -47, y: -6 };
  }
  const logic = modelId.startsWith("logic-");
  const cylinder = modelId === "pneumatic-cylinder-single" || modelId === "pneumatic-cylinder-double";
  const valve = modelId === "pneumatic-valve-5-2" || modelId === "pneumatic-valve-3-2";
  if (!logic && !cylinder && !valve) return undefined;
  if (terminalId === "common") return { x: 0, y: 27 };
  if (terminalId === "out") return { x: 47, y: 0 };
  if (terminalId === "motion") return { x: -47, y: modelId.endsWith("double") ? 18 : 14 };
  if (terminalId === "in") return { x: -47, y: cylinder ? -14 : 0 };
  if (terminalId === "in-a") return { x: -47, y: modelId.endsWith("double") ? -18 : -12 };
  if (terminalId === "in-b") return { x: -47, y: modelId.endsWith("double") ? 0 : 12 };
  return undefined;
}

export function usesExternalSwitchTerminalLabels(symbolId: string | undefined): boolean {
  return Boolean(symbolId && /^(?:breaker(?:-|$)|switch-disconnector-)/.test(symbolId));
}

export function componentLabelOffsets(rotation: ComponentInstance["rotation"], definitionId?: string, size = 1, layout?: ComponentInstance["schematicLayout"]) {
  const reference = rotation === 90 || rotation === 270 ? 75 : 50;
  if (definitionId === sm1223DefinitionId) {
    const labelY = reference === 75 ? 175 : 81;
    return { reference: labelY, kind: labelY + 17 };
  }
  if (definitionId === "motor.six-terminal" || definitionId === "iec.induction-motor.41") return { reference: reference + 28, kind: reference + 45 };
  if (layout === "grid-pilz-relay") return { reference: 105, kind: 122 };
  if (definitionId === "iec.safety-relay.01") return { reference: reference + 14, kind: reference + 31 };
  if (rotation !== 90 && catalogById.get(definitionId ?? "")?.symbolId.startsWith("pneumatic-vovg-")) {
    // Terminal text sits 17 drawing units below the lower vertical lead, independently of symbol scale.
    const lowerTerminal = layout === "grid-vovg" ? 60 : rotation === 270 ? 52 : 38;
    const baseline = lowerTerminal + 22 + (17 + 5) / size;
    return { reference: baseline, kind: baseline + 17 };
  }
  return { reference, kind: reference + 17 };
}

/** Include upright labels as well as the rotated symbol in placement clearance. */
export function componentFootprint(x: number, y: number, rotation: ComponentInstance["rotation"], definitionId?: string, size = 1) {
  const sideways = rotation === 90 || rotation === 270;
  if (definitionId === sm1223DefinitionId) {
    const halfWidth = (sideways ? 70 : 162) * size;
    return { left: x - halfWidth, right: x + halfWidth, top: y - (sideways ? 164 : 72) * size,
      bottom: y + componentLabelOffsets(rotation, definitionId).kind * size + 8 };
  }
  if (definitionId === "iec.safety-relay.01") {
    const halfWidth = (sideways ? 77 : 106) * size;
    return { left: x - halfWidth, right: x + halfWidth, top: y - (sideways ? 91 : 70) * size, bottom: y + componentLabelOffsets(rotation, definitionId).kind * size + 8 };
  }
  const halfWidth = (Math.max(sideways ? 35 : 55, 55) + 6) * size;
  const terminalExtension = (definitionId === "motor.six-terminal" || definitionId === "iec.induction-motor.41" ? 16 : 0) * size;
  return { left: x - halfWidth, right: x + halfWidth, top: y - (sideways ? 55 : 35) * size - 6 - terminalExtension, bottom: y + componentLabelOffsets(rotation, definitionId, size).kind * size + 8 };
}

export function componentFitsSheet(x: number, y: number, rotation: ComponentInstance["rotation"], definitionId?: string, size = 1): boolean {
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(size) || size < .5 || size > maxSchematicSymbolSize(definitionId)) return false;
  const bounds = componentFootprint(x, y, rotation, definitionId, size);
  return bounds.left >= 10 && bounds.right <= 1090 && bounds.top >= 90 && bounds.bottom <= 770;
}

export function rotateOffset(x: number, y: number, rotation: ComponentInstance["rotation"]) {
  if (rotation === 90) return { x: -y, y: x };
  if (rotation === 180) return { x: -x, y: -y };
  if (rotation === 270) return { x: y, y: -x };
  return { x, y };
}


export function panelHardwareDimensions(definitionId: string, properties?: ComponentInstance["properties"]) {
  const definition = catalogById.get(definitionId);
  const symbol = definition?.symbolId;
  const panel = symbol === "panel-enclosure" || symbol === "panel-mounting-plate";
  if (!panel && symbol !== "panel-din-rail" && symbol !== "cable-tray") return undefined;
  const dimension = (key: string) => {
    const value = properties?.[key];
    return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : Number(definition?.propertiesSchema[key]);
  };
  return {
    length: dimension(panel ? "widthMm" : symbol === "panel-din-rail" ? "cutLengthMm" : "lengthMm"),
    width: dimension(panel ? "heightMm" : "widthMm"),
    depth: dimension("depthMm"),
  };
}

export function panelHardwareBounds(component: ComponentInstance) {
  const hardware = !component.customSymbolGraphics?.length ? panelHardwareDimensions(component.definitionId, component.properties) : undefined;
  if (!hardware) return undefined;
  const sideways = component.rotation === 90 || component.rotation === 270;
  const halfWidth = (sideways ? hardware.width : hardware.length) / 2;
  const halfHeight = (sideways ? hardware.length : hardware.width) / 2;
  return { left: component.x - halfWidth, right: component.x + halfWidth, top: component.y - halfHeight, bottom: component.y + halfHeight };
}

export function panelMountingPattern(component: ComponentInstance) {
  if (component.definitionId !== "rittal.ax.1031000.included-plate" || component.customSymbolGraphics?.length) return undefined;
  const hardware = panelHardwareDimensions(component.definitionId, component.properties);
  if (hardware?.length !== 330 || hardware.width !== 275) return undefined;
  const diameter = component.properties.customBoreDiameterMm;
  return {
    bore: typeof diameter === "number" && diameter > 0 && diameter < 25 ? diameter : 0,
    centres: [-140, 140].flatMap(x => [-125, 125].map(y => ({ x, y }))),
  };
}

export function instanceFootprint(component: ComponentInstance, millimetres = false) {
  const hardware = millimetres ? panelHardwareBounds(component) : undefined;
  if (hardware) {
    return { left: Math.min(hardware.left - 6, component.x - 68), right: Math.max(hardware.right + 6, component.x + 68),
      top: hardware.top - 6, bottom: hardware.bottom + 35 };
  }
  const { x, y, rotation, definitionId, size = 1 } = component;
  const bounds = componentFootprint(x, y, rotation, definitionId, size);
  if (component.schematicLayout === "grid-vovg") {
    bounds.bottom = Math.max(bounds.bottom, y + componentLabelOffsets(rotation, definitionId, size, component.schematicLayout).kind * size + 8);
  }
  const include = (point: { x: number; y: number }, margin: number) => {
    const offset = rotateOffset(point.x * size * (component.mirrored ? -1 : 1), point.y * size, rotation);
    bounds.left = Math.min(bounds.left, x + offset.x - margin);
    bounds.right = Math.max(bounds.right, x + offset.x + margin);
    bounds.top = Math.min(bounds.top, y + offset.y - margin);
    bounds.bottom = Math.max(bounds.bottom, y + offset.y + margin);
  };
  for (const graphic of component.customSymbolGraphics ?? []) {
    const margin = Math.max(graphic.strokeWidth, component.lineWeight ?? 0) * size / 2 + 4;
    for (const point of graphic.points ?? [{ x: graphic.x1, y: graphic.y1 }, { x: graphic.x2, y: graphic.y2 }]) include(point, margin);
  }
  const definition = catalogById.get(definitionId);
  for (const terminal of component.customTerminals ?? definition?.terminals ?? []) {
    const position = schematicLayoutTerminalPosition(component.schematicLayout, definition, terminal, Number(component.properties.poles)) ?? terminal.position;
    if (position) include(position, 8);
  }
  for (const point of Object.values(component.customTerminalOffsets ?? {})) include(point, 8);
  return bounds;
}

export function componentFootprintsOverlap(left: ReturnType<typeof componentFootprint>, right: ReturnType<typeof componentFootprint>): boolean {
  return left.left < right.right && left.right > right.left && left.top < right.bottom && left.bottom > right.top;
}
