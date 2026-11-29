import { fusePoleClosed } from "./industrialDevices";
import { conflictingSignalDrivers } from "../electrical/signalDrivers";
import { evaluateWiredControl } from "./wiredControl";
import { traceOverloadCurrents, type NominalCurrentLoad } from "./overloadCurrent";
import { evaluateFunctionalModel, evaluateFunctionalSignal, type FunctionalModelResult, type FunctionalSignal, type SignalUnit } from "./functionalModels";
import type { CircuitDocument, ElectricalComponentDefinition, TerminalDefinition } from "../types/electrical";
import { displayTerminalLabel } from "../electrical/terminalLabels";
import { windingConnection } from "../electrical/windingConnections";
import { functionalOutputTerminals, panelMeterSignalUnits } from "../electrical/signalContracts";
import { inductionMotorOperatingPoint } from "./inductionMotor";

export interface CircuitModelRun { componentId: string; reference: string; modelId: string; output: FunctionalModelResult; evaluatedProperties: Readonly<Record<string, string | number | boolean>>; }

const endpointKey = (componentId: string, terminalId: string) => `${componentId}.${terminalId}`;

const numericalUnits: SignalUnit[] = ["milliamp", "plc-raw", "ohm", "millivolt", "hertz", "acceleration", "pulse-count", "ampere", "scalar"];
type InputBinding = { property: string; acceptedUnits: SignalUnit[]; pairedProperty?: string; boundProperty?: string; requiresWire?: string; };

function inputBinding(modelId: string, terminalId: string, measurementKind?: string | number | boolean): InputBinding | undefined {
  if (modelId === "hvac-damper" && terminalId === "in") return { property: "runtimeDamperOpenCommand", acceptedUnits: ["boolean"], boundProperty: "runtimeDamperCommandBound", requiresWire: "requireWiredCommand" };
  if ((modelId === "hvac-thermostat" || modelId === "hvac-humidistat") && terminalId === "in") return { property: "enabled", acceptedUnits: ["boolean"] };
  if (modelId === "pneumatic-valve-5-2" && ["in-a", "in-b"].includes(terminalId)) return { property: terminalId === "in-a" ? "extendCoil" : "retractCoil", acceptedUnits: ["boolean"] };
  if (modelId === "pneumatic-valve-3-2" && terminalId === "in") return { property: "energized", acceptedUnits: ["boolean"] };
  if (["pneumatic-cylinder-single", "pneumatic-cylinder-double"].includes(modelId)) {
    if (terminalId === "motion") return { property: "motionCommand", acceptedUnits: ["motion"], boundProperty: "runtimeMotionBound" };
    if (terminalId === "in" || terminalId === "in-a") return { property: "extendCommand", acceptedUnits: ["boolean"], boundProperty: "runtimeDirectBound" };
    if (terminalId === "in-b") return { property: "retractCommand", acceptedUnits: ["boolean"], boundProperty: "runtimeDirectBound" };
  }
  if (modelId === "catalog-plc-digital-io" && terminalId === "ai-0") return { property: "analogInput0", acceptedUnits: ["plc-raw"], requiresWire: "requireWiredAi0" };
  if (modelId === "catalog-plc-digital-io" && terminalId === "ai-1") return { property: "analogInput1", acceptedUnits: ["plc-raw"], requiresWire: "requireWiredAi1" };
  if (modelId === "catalog-safety-relay") {
    if (terminalId === "s11") return { property: "channelAClosed", acceptedUnits: ["boolean"] };
    if (terminalId === "s21") return { property: "channelBClosed", acceptedUnits: ["boolean"] };
    if (terminalId === "s34") return { property: "reset", acceptedUnits: ["boolean"] };
  }
  if (modelId === "safety-dual-relay") {
    if (terminalId === "in-a") return { property: "channelAClosed", acceptedUnits: ["boolean"] };
    if (terminalId === "in-b") return { property: "channelBClosed", acceptedUnits: ["boolean"] };
    if (terminalId === "reset") return { property: "reset", acceptedUnits: ["boolean"] };
  }
  if (modelId === "thermal-overload-dol-v1" && ["aux-95", "aux-97"].includes(terminalId)) return { property: terminalId === "aux-95" ? "aux95Input" : "aux97Input", acceptedUnits: ["boolean"] };
  if (modelId === "catalog-motor-starter" && terminalId === "a1") return { property: "energized", acceptedUnits: ["boolean"] };
  if (modelId === "catalog-motor-starter" && ["aux-13", "aux-21"].includes(terminalId)) return { property: terminalId === "aux-13" ? "aux13Input" : "aux21Input", acceptedUnits: ["boolean"] };
  if (modelId === "catalog-on-delay-timer" && terminalId === "a1") return { property: "energized", acceptedUnits: ["boolean"] };
  if (modelId === "catalog-on-delay-timer" && terminalId === "15") return { property: "timerContactCommon", acceptedUnits: ["boolean"] };
  if (modelId === "catalog-panel-meter" && terminalId === "signal") {
    return { property: "measuredValue", acceptedUnits: panelMeterSignalUnits(measurementKind), requiresWire: "requireWiredInput" };
  }
  if (modelId === "catalog-feed-through-terminal" && terminalId === "1") return { property: "inputSignal", acceptedUnits: ["boolean"] };
  if (modelId === "catalog-interface-relay" && terminalId === "a1") return { property: "energized", acceptedUnits: ["boolean"] };
  if (modelId === "catalog-interface-relay" && /^[1-3]1$/.test(terminalId)) return { property: `contact${terminalId}`, acceptedUnits: ["boolean"] };
  if (modelId === "catalog-selector-switch" && ["13", "21"].includes(terminalId)) return { property: "inputSignal", acceptedUnits: ["boolean"] };
  if (modelId === "catalog-plc-digital-io" && ["in-0", "in-1"].includes(terminalId)) return { property: terminalId === "in-0" ? "inputA" : "inputB", acceptedUnits: ["boolean"] };
  if (modelId === "catalog-solenoid-actuator" && terminalId === "a1") return { property: "energized", acceptedUnits: ["boolean"] };
  if (terminalId === "in") {
    if (modelId === "signal-adc") return { property: "milliamp", acceptedUnits: ["milliamp"], requiresWire: "requireWiredInput" };
    if (modelId === "signal-current-transmitter") return { property: "inputAmps", acceptedUnits: ["ampere"], requiresWire: "requireWiredInput" };
    if (modelId === "signal-resistance-transmitter") return { property: "resistanceOhm", acceptedUnits: ["ohm"], requiresWire: "requireWiredInput" };
    if (modelId === "signal-dac") return { property: "raw", acceptedUnits: ["plc-raw"] };
    return { property: "input", acceptedUnits: ["boolean"] };
  }
  if (terminalId === "in-a") return modelId.startsWith("logic-comparator-") || modelId.startsWith("logic-math-") ? { property: "left", acceptedUnits: numericalUnits, pairedProperty: "right" } : { property: "inputA", acceptedUnits: ["boolean"] };
  if (terminalId === "in-b") return modelId.startsWith("logic-comparator-") || modelId.startsWith("logic-math-") ? { property: "right", acceptedUnits: numericalUnits, pairedProperty: "left" } : { property: "inputB", acceptedUnits: ["boolean"] };
  return undefined;
}

const sameSignal = (left: FunctionalSignal | undefined, right: FunctionalSignal) => left?.unit === right.unit && left.value === right.value && left.error === right.error;

function definitions(document: CircuitDocument, catalog: Map<string, ElectricalComponentDefinition>) {
  return new Map(document.components.flatMap((component) => { const definition = catalog.get(component.definitionId); return definition ? [[component.id, definition] as const] : []; }));
}

function propagateWires(document: CircuitDocument, definitionsByComponent: Map<string, ElectricalComponentDefinition>, signals: Map<string, FunctionalSignal>) {
  let changed = false;
  const direction = (componentId: string, terminalId: string): TerminalDefinition["direction"] | undefined => definitionsByComponent.get(componentId)?.terminals.find((terminal) => terminal.id === terminalId)?.direction;
  for (const wire of document.wires) {
    const from = endpointKey(wire.from.componentId, wire.from.terminalId);
    const to = endpointKey(wire.to.componentId, wire.to.terminalId);
    const fromSignal = signals.get(from);
    const toSignal = signals.get(to);
    if (fromSignal !== undefined && direction(wire.to.componentId, wire.to.terminalId) !== "output" && !sameSignal(signals.get(to), fromSignal)) { signals.set(to, fromSignal); changed = true; }
    if (toSignal !== undefined && direction(wire.from.componentId, wire.from.terminalId) !== "output" && !sameSignal(signals.get(from), toSignal)) { signals.set(from, toSignal); changed = true; }
  }
  return changed;
}

export function executeCircuitModels(document: CircuitDocument, catalog: Map<string, ElectricalComponentDefinition>): CircuitModelRun[] {
  const definitionsByComponent = definitions(document, catalog);
  const properties = new Map<string, Record<string, string | number | boolean>>(document.components.flatMap((component) => {
    const definition = definitionsByComponent.get(component.id);

    return definition ? [[component.id, { ...definition.propertiesSchema, ...component.properties }]] : [];
  }));
  if (document.id !== "reference-dol-motor-starter") for (const c of document.components) {
    const p = properties.get(c.id);
    if (definitionsByComponent.get(c.id)?.simulationModelId === "thermal-overload-dol-v1" && p?.thermalEnabled === true) {
      p.tripped = p.tripped === true || p.runtimeThermalTripped === true;
      if (p.runtimeThermalError) p.runtimeSignalError = p.runtimeThermalError;
    }
  }
  const fixedDrawing = document.id === "reference-dol-motor-starter";
  const hasIndicator = [...definitionsByComponent.values()].some((definition) => definition.simulationModelId === "indicator-lamp-v1");
  const digitalInputs = new Map<string, string>();
  const wiredCoils = !fixedDrawing || hasIndicator ? evaluateWiredControl(document, catalog, digitalInputs) : new Map();
  for (const [id, inputState] of digitalInputs) properties.get(id)!.runtimeDigitalInputs = inputState;
  for (const [id, coil] of wiredCoils) {
    const active = properties.get(id)!;
    if (definitionsByComponent.get(id)?.simulationModelId === "indicator-lamp-v1") {
      active.runtimeLampLit = coil.energized;
      active.runtimeLampVoltageV = coil.voltageV;
      if (coil.error) active.runtimeSignalError = coil.error;
      continue;
    }
    if (fixedDrawing) continue;
    active.energized = coil.energized;
    active.runtimeCoilVoltageV = coil.voltageV;
    active.runtimeCoilEnergized = coil.energized;
    if (coil.error) active.runtimeSignalError = coil.error;
  }
  const signals = new Map<string, FunctionalSignal>();
  const conflictingOutputs = new Map(conflictingSignalDrivers(document, catalog).flatMap(({ endpoints, message }) =>
    endpoints.map(({ componentId, terminalId }) => [endpointKey(componentId, terminalId), message] as const)));

  const wiredTerminals = new Set(document.wires.flatMap(({ from, to }) => [
    endpointKey(from.componentId, from.terminalId), endpointKey(to.componentId, to.terminalId),
  ]));
  const inputUnits = new Map<string, SignalUnit>();
  const requiredSignals = new Map<string, string>();
  const modelErrors = new Map([...properties].map(([id, values]) => [id, values.runtimeSignalError]));
  const settleSignals = (undriven: ReadonlyMap<string, string>) => {
    for (let iteration = 0; iteration < Math.max(12, document.components.length + 1); iteration += 1) {
      let changed = false;
      for (const component of document.components) {
        const definition = definitionsByComponent.get(component.id);
        const activeProperties = properties.get(component.id);
        if (!definition || !activeProperties) continue;
        const inputErrors = new Set<string>();
        for (const [index, terminal] of definition.terminals.entries()) {
          if (terminal.direction === "output") continue;
          const key = endpointKey(component.id, terminal.id);
          const incoming = signals.get(key);
          const binding = inputBinding(definition.simulationModelId, terminal.id, activeProperties.measurementKind);
          const pairedUnit = binding?.pairedProperty ? inputUnits.get(`${component.id}.${binding.pairedProperty}`) : undefined;
          const unitError = incoming && binding ? !binding.acceptedUnits.includes(incoming.unit) ? `Signal unit ${incoming.unit} is not accepted at ${component.reference}.${terminal.id}.` : pairedUnit && pairedUnit !== incoming.unit ? `Mixed signal units ${pairedUnit}/${incoming.unit} at ${component.reference}.` : undefined : undefined;
          const required = binding?.requiresWire && activeProperties[binding.requiresWire] === true;
          const wired = wiredTerminals.has(key);
          const terminalType = binding?.acceptedUnits.includes("boolean") ? "control" : "analog";
          const terminalLabel = component.terminalLabels?.[terminal.id] ?? displayTerminalLabel(component.properties, index, terminal.label);
          if (required && wired) {
            requiredSignals.set(key, `Required ${terminalType} terminal ${component.reference}.${terminalLabel} has no driving signal.`);
          }
          const inputError = required && !wired ? `Required ${terminalType} terminal ${component.reference}.${terminalLabel} has no wire.` : undriven.get(key) ?? incoming?.error ?? unitError;
          if (inputError && binding) {
            inputErrors.add(inputError);
            if (binding.property === "analogInput0") activeProperties.runtimeInvalidAi0 = true;
            if (binding.property === "analogInput1") activeProperties.runtimeInvalidAi1 = true;
            if (binding.acceptedUnits.includes("boolean") && activeProperties[binding.property] !== false) { activeProperties[binding.property] = false; changed = true; }
            continue;
          }
          if (binding?.property === "analogInput0") activeProperties.runtimeInvalidAi0 = false;
          if (binding?.property === "analogInput1") activeProperties.runtimeInvalidAi1 = false;
          const inputUnitKey = binding ? `${component.id}.${binding.property}` : "";
          const value = definition.simulationModelId === "catalog-panel-meter" && typeof incoming?.value === "number" &&
            ((activeProperties.measurementKind === "Current" && incoming.unit === "milliamp") ||
             (activeProperties.measurementKind === "Voltage" && incoming.unit === "millivolt"))
            ? incoming.value / 1000 : incoming?.value;
          if (incoming !== undefined && value !== undefined && binding && binding.acceptedUnits.includes(incoming.unit) && (!pairedUnit || pairedUnit === incoming.unit) && (activeProperties[binding.property] !== value || inputUnits.get(inputUnitKey) !== incoming.unit)) {
            activeProperties[binding.property] = value;
            if (binding.boundProperty) activeProperties[binding.boundProperty] = true;
            inputUnits.set(inputUnitKey, incoming.unit);
            changed = true;
          }
        }
        const message = definition.simulationModelId === "catalog-plc-digital-io"
          ? [...inputErrors].join(" · ")
          : [...inputErrors].at(-1) ?? modelErrors.get(component.id) ?? "";
        if (message !== (activeProperties.runtimeSignalError ?? "")) {
          if (message) activeProperties.runtimeSignalError = message;
          else delete activeProperties.runtimeSignalError;
          changed = true;
        }
        const outputs = functionalOutputTerminals(definition);
        for (const output of outputs) {
          const key = endpointKey(component.id, output.id);
          const conflict = conflictingOutputs.get(key);
          const signal: FunctionalSignal | undefined = conflict
            ? { unit: "boolean", value: false, error: conflict }
            : evaluateFunctionalSignal(definition.simulationModelId, activeProperties, output.id);
          if (signal === undefined) continue;
          if (!sameSignal(signals.get(key), signal)) { signals.set(key, signal); changed = true; }
        }
      }
      if (!propagateWires(document, definitionsByComponent, signals) && !changed) break;
    }
  };
  settleSignals(new Map());
  // Diagnose only after the normal sources have propagated through the network.
  const undriven = new Map([...requiredSignals].filter(([key]) => !signals.has(key)));
  if (undriven.size) settleSignals(undriven);
  const hasPhysicalControlSupply = document.components.some(component => {
    const model = definitionsByComponent.get(component.id)?.simulationModelId;
    return model === "control-supply-v1" || model === "catalog-dc-control-supply";
  });
  if (hasPhysicalControlSupply) for (const [id, coil] of wiredCoils) {
    if (fixedDrawing || definitionsByComponent.get(id)?.simulationModelId === "indicator-lamp-v1") continue;
    const active = properties.get(id);
    if (!active) continue;
    // A1 Boolean feedback can loop through NC interlocks; when a real control
    // supply is present, use the evaluated voltage across A1/A2 as authority.
    active.energized = coil.energized;
    active.runtimeCoilVoltageV = coil.voltageV;
    active.runtimeCoilEnergized = coil.energized;
    if (coil.error) active.runtimeSignalError = coil.error;
  }
  // Trace each phase through actual wires and closed switching paths.
  // Component commands alone cannot supply a motor with power.
  const powerEdges = new Map<string, string[]>();
  const link = (from: string, to: string) => powerEdges.set(from, [...(powerEdges.get(from) ?? []), to]);
  for (const wire of document.wires) {
    const from = endpointKey(wire.from.componentId, wire.from.terminalId);
    const to = endpointKey(wire.to.componentId, wire.to.terminalId);
    link(from, to); link(to, from);
  }
  const powered = new Map<string, Set<string>>();
  const frequencies = new Map<string, number>();
  const queue: Array<[string, string, number]> = [];
  const phaseOutput = (id: string, phase: string) => endpointKey(id, definitionsByComponent.get(id)?.simulationModelId === "three-phase-source-v1" ? phase : `${phase}-out`);
  for (const component of document.components) {
    const model = definitionsByComponent.get(component.id)?.simulationModelId;
    const p = properties.get(component.id) ?? {};
    if ((model === "catalog-ac-supply" && p.outputEnabled === true) ||
        (model === "three-phase-source-v1" && Number.isFinite(p.voltageV) && Number(p.voltageV) > 0)) {
      for (const phase of ["l1", "l2", "l3"]) queue.push([phaseOutput(component.id, phase), `${component.id}:${phase}`, Number(p.frequencyHz ?? 50)]);
    }
    const conducting = model === "catalog-circuit-breaker" || model === "breaker-3p-v1" ? p.closed === true
      : (model === "catalog-motor-starter" || model === "contactor-dol-v1") ? p.energized === true
      : false;
    const definition = definitionsByComponent.get(component.id);
    if (definition?.id === "panel.busbar-3p-n") {
      for (const rail of ["l1", "l2", "l3", "n"]) {
        const left = endpointKey(component.id, `${rail}-left`);
        const right = endpointKey(component.id, `${rail}-right`);
        link(left, right);
        link(right, left);
      }
    }
    if (definition && /^(breaker-acti9|switch-disconnector)-/.test(definition.symbolId)) {
      p.poles = definition.terminals.length / 2;
      if (conducting) {
        for (const { id } of definition.terminals) {
          if (id.endsWith("-in")) link(endpointKey(component.id, id), endpointKey(component.id, id.replace(/-in$/, "-out")));
        }
      }
      continue;
    }
    for (const phase of ["l1", "l2", "l3"] as const) {
      if (!conducting && !(model === "catalog-fuse-switch" && fusePoleClosed(p, phase))) continue;
      link(endpointKey(component.id, `${phase}-in`), endpointKey(component.id, `${phase}-out`));
    }
    if (model === "thermal-overload-dol-v1") for (let phase = 1; phase <= 3; phase++) link(endpointKey(component.id, `l${phase}-in`), endpointKey(component.id, `t${phase}`));
  }
  const propagatePower = () => {
    for (let index = 0; index < queue.length; index++) {
      const [terminal, phase, frequency] = queue[index];
      const phases = powered.get(terminal) ?? new Set<string>();
      if (phases.has(phase)) continue;
      phases.add(phase);
      powered.set(terminal, phases);
      frequencies.set(`${terminal}|${phase}`, frequency);
      for (const next of powerEdges.get(terminal) ?? []) queue.push([next, phase, frequency]);
    }
    queue.length = 0;
  };
  propagatePower();
  for (const component of document.components) {
    if (definitionsByComponent.get(component.id)?.simulationModelId !== "catalog-variable-frequency-drive") continue;
    const p = properties.get(component.id)!;
    const inputs = ["l1-in", "l2-in", "l3-in"].map(id => endpointKey(component.id, id));
    const feeds = inputs.map(input => [...(powered.get(input) ?? [])]);
    const supplyFrequency = frequencies.get(`${inputs[0]}|${feeds[0][0]}`);
    const sources = feeds.flat().map(feed => feed.slice(0, feed.lastIndexOf(":")));
    p.runtimeInputReady = feeds.every(feed => feed.length === 1) && new Set(feeds.flat()).size === 3
      && new Set(sources).size === 1 && supplyFrequency !== undefined && Number.isFinite(supplyFrequency) && supplyFrequency > 0
      && inputs.every((input, index) => frequencies.get(`${input}|${feeds[index][0]}`) === supplyFrequency);
    const frequency = Math.min(Number(p.commandHz ?? 0), Number(p.maximumFrequencyHz ?? 0));
    if (p.enabled !== true || !p.runtimeInputReady || !Number.isFinite(frequency) || frequency <= 0) continue;
    for (const [index, terminalId] of ["u1", "v1", "w1"].entries()) {
      queue.push([endpointKey(component.id, terminalId), feeds[index][0], frequency]);
    }
  }
  propagatePower();
  const currentLoads: NominalCurrentLoad[] = [];
  const threePhaseSupply = (componentId: string, terminalIds = ["u1", "v1", "w1"]) => {
    const terminals = terminalIds.map((terminal) => endpointKey(componentId, terminal));
    const feeds = terminals.map((terminal) => [...(powered.get(terminal) ?? [])]);
    const currentFeeds = terminals.flatMap((terminal, index) => feeds[index].map((feed) => {
      const separator = feed.lastIndexOf(":");
      return { terminal, source: phaseOutput(feed.slice(0, separator), feed.slice(separator + 1)) };
    }));
    const phases = feeds.flat();
    const sources = new Set(phases.map((feed) => feed.slice(0, feed.lastIndexOf(":"))));
    const inputFrequencies = terminals.map((terminal, index) => frequencies.get(`${terminal}|${feeds[index][0]}`));
    const frequency = inputFrequencies[0];
    const validFrequency = frequency !== undefined && Number.isFinite(frequency) && frequency > 0 && inputFrequencies.every((value) => value === frequency);
    return { feeds, currentFeeds, valid: feeds.every((feed) => feed.length === 1) && new Set(phases).size === 3 && sources.size === 1, sourceId: [...sources][0], frequency, validFrequency };
  };
  const phaseSupplyError = (reference: string) => `${reference} does not have three distinct phases from one supply; unbalanced winding current is unavailable.`;
  for (const component of document.components) {
    const model = definitionsByComponent.get(component.id)?.simulationModelId;
    if (model !== "catalog-induction-motor" && model !== "induction-motor-educational-v1") continue;
    const p = properties.get(component.id)!;
    const { feeds, currentFeeds, valid, frequency, validFrequency } = threePhaseSupply(component.id);
    const requested = model === "induction-motor-educational-v1" || p.energized === true;
    p.energized = requested && valid && validFrequency;
    if (requested && currentFeeds.length && !p.energized) {
      const error = valid ? `${component.reference} does not have one valid supply frequency; motor current is unavailable.` : phaseSupplyError(component.reference);
      p.runtimeSignalError = error;
      currentLoads.push({ reference: component.reference, currentA: NaN, feeds: currentFeeds, error });
    }
    if (p.energized) {
      currentLoads.push({ reference: component.reference, currentA: Number(p.ratedCurrentA) > 0 ? Number(p.ratedCurrentA) : NaN, feeds: currentFeeds });
      const order = feeds.map((feed) => Number(feed[0].slice(-1)));
      let inversions = 0;
      for (let left = 0; left < order.length; left++) for (let right = left + 1; right < order.length; right++) if (order[left] > order[right]) inversions++;
      const direction = inversions % 2 ? -1 : 1;
      const ratedFrequency = Number(p.ratedFrequencyHz ?? (model === "induction-motor-educational-v1" ? p.frequencyHz : 50));
      if (Number.isFinite(ratedFrequency) && ratedFrequency > 0) {
        p.nominalSpeedRpm = Math.abs(Number(p.nominalSpeedRpm)) * frequency! / ratedFrequency * direction;
      }
    }
  }
  for (const component of document.components) {
    if (definitionsByComponent.get(component.id)?.simulationModelId !== "six-terminal-windings") continue;
    const p = properties.get(component.id)!;
    const contacts = document.components.filter(item => ["catalog-motor-starter", "contactor-dol-v1"].includes(definitionsByComponent.get(item.id)?.simulationModelId ?? "") && properties.get(item.id)?.energized === true).flatMap(item => ["l1", "l2", "l3"].map((phase): [{ componentId: string; terminalId: string }, { componentId: string; terminalId: string }] => [{ componentId: item.id, terminalId: `${phase}-in` }, { componentId: item.id, terminalId: `${phase}-out` }]));
    const connection = windingConnection(document, component.id, contacts);
    const { feeds, currentFeeds, valid, sourceId } = threePhaseSupply(component.id);
    if (!valid) {
      if (connection !== "open" && currentFeeds.length) {
        const error = phaseSupplyError(component.reference);
        p.runtimeMotorSupplyError = error;
        currentLoads.push({ reference: component.reference, currentA: NaN, feeds: currentFeeds, error });
      }
      continue;
    }
    const lineVoltageV = Number(properties.get(sourceId)?.nominalVoltageV ?? 0);
    const impedance = Math.hypot(Number(p.resistanceOhm), Number(p.reactanceOhm));
    let currentA = connection === "open" ? 0
      : connection === "star" && Number(p.resistanceOhm) > 0 && Number(p.reactanceOhm) >= 0 && Number.isFinite(impedance) && Number.isFinite(lineVoltageV) ? lineVoltageV / Math.sqrt(3) / impedance
      : connection === "delta" && Number(p.resistanceOhm) > 0 && Number(p.reactanceOhm) >= 0 && Number.isFinite(impedance) && Number.isFinite(lineVoltageV) ? Math.sqrt(3) * lineVoltageV / impedance
      : NaN;
    if ((p.equivalentCircuitEnabled === true || p.mechanicalTransientEnabled === true) && connection !== "open") {
      const motorFrequencies = ["u1", "v1", "w1"].map((terminal, index) => frequencies.get(`${endpointKey(component.id, terminal)}|${feeds[index][0]}`));
      const supplyFrequencyHz = motorFrequencies[0];
      try {
        if (p.mechanicalTransientEnabled === true && p.equivalentCircuitEnabled !== true) throw new Error("Enable the explicit motor equivalent circuit before enabling mechanical transients.");
        if (connection !== "star" && connection !== "delta") throw new Error("Motor winding topology is not a valid star or delta connection.");
        if (supplyFrequencyHz === undefined || !Number.isFinite(supplyFrequencyHz) || supplyFrequencyHz <= 0 || motorFrequencies.some(value => value !== supplyFrequencyHz)) throw new Error("Motor terminals do not share one valid supply frequency.");
        if (Number(p.frequencyHz) !== supplyFrequencyHz) throw new Error("Motor equivalent-circuit frequency must match the powered supply frequency.");
        const polePairs = Number(p.polePairs);
        if (!Number.isInteger(polePairs) || polePairs < 1) throw new Error("Motor pole pairs must be a positive integer.");
        const synchronousSpeedRpm = 60 * supplyFrequencyHz / polePairs;
        let slip = Number(p.slip);
        if (p.mechanicalTransientEnabled === true) {
          const inertia = Number(p.rotorInertiaKgM2), loadTorque = Number(p.loadTorqueNm);
          const speed = Number(p.runtimeRotorSpeedRpm ?? p.initialRotorSpeedRpm ?? 0);
          if (!Number.isFinite(inertia) || inertia <= 0) throw new Error("Enter a positive rotor inertia before enabling mechanical transients.");
          if (!Number.isFinite(loadTorque) || loadTorque < 0) throw new Error("Enter a finite non-negative mechanical load torque.");
          if (!Number.isFinite(speed) || speed < 0 || speed > synchronousSpeedRpm) throw new Error("Initial rotor speed must be between zero and synchronous speed.");
          p.runtimeRotorSpeedRpm = speed;
          p.runtimeLoadTorqueNm = loadTorque;
          slip = Math.max(0, 1 - speed / synchronousSpeedRpm);
          p.runtimeSlip = slip;
        }
        const point = inductionMotorOperatingPoint({
          statorResistanceOhm: Number(p.statorResistanceOhm), statorReactanceOhm: Number(p.statorReactanceOhm),
          rotorResistanceOhm: Number(p.rotorResistanceOhm), rotorReactanceOhm: Number(p.rotorReactanceOhm),
          magnetizingReactanceOhm: Number(p.magnetizingReactanceOhm), frequencyHz: supplyFrequencyHz, polePairs: Number(p.polePairs),
        }, lineVoltageV, slip, connection);
        currentA = point.lineCurrentA;
        p.runtimeMotorModelError = "";
        p.runtimeMotorLineCurrentA = point.lineCurrentA;
        p.runtimeMotorPhaseCurrentA = point.phaseCurrentA;
        p.runtimeElectromagneticTorqueNm = point.electromagneticTorqueNm;
        p.runtimeSynchronousSpeedRpm = point.synchronousSpeedRpm;
      } catch (cause) {
        currentA = NaN;
        p.runtimeMotorModelError = cause instanceof Error ? cause.message : "Invalid motor equivalent-circuit input.";
        p.runtimeMotorLineCurrentA = NaN;
        p.runtimeElectromagneticTorqueNm = NaN;
      }
    } else if (p.mechanicalTransientEnabled === true && connection === "open") {
      p.runtimeElectromagneticTorqueNm = 0;
      p.runtimeMotorLineCurrentA = 0;
      p.runtimeMotorModelError = "";
    }
    currentLoads.push({ reference: component.reference, currentA, feeds: currentFeeds });
  }
  const overloads = document.components.filter(c => definitionsByComponent.get(c.id)?.simulationModelId === "thermal-overload-dol-v1").map(c => ({ id: c.id, poles: [1, 2, 3].map(phase => ({ input: endpointKey(c.id, `l${phase}-in`), output: endpointKey(c.id, `t${phase}`) })) }));
  // Do not silently treat connected but unsupported load families as zero current.
  const supportedPowerModels = new Set(["catalog-ac-supply", "catalog-circuit-breaker", "catalog-motor-starter", "contactor-dol-v1", "thermal-overload-dol-v1", "catalog-induction-motor", "six-terminal-windings", "power-junction", "safety-phase-failure"]);
  for (const c of document.components) {
    const definition = definitionsByComponent.get(c.id);
    if (!definition || supportedPowerModels.has(definition.simulationModelId)) continue;
    const feeds = definition.terminals.filter(t => t.kind === "power" && t.direction !== "output").flatMap(t => [...(powered.get(endpointKey(c.id, t.id)) ?? [])].map(feed => {
      const separator = feed.lastIndexOf(":");
      return { terminal: endpointKey(c.id, t.id), source: endpointKey(feed.slice(0, separator), `${feed.slice(separator + 1)}-out`) };
    }));
    if (feeds.length) currentLoads.push({ reference: `${c.reference} (unsupported current model)`, currentA: NaN, feeds });
  }
  const unsupportedTransfers = document.components.filter(c => definitionsByComponent.get(c.id)?.simulationModelId === "catalog-variable-frequency-drive").flatMap(c => ["l1", "l2", "l3"].map(phase => endpointKey(c.id, `${phase}-in`)));
  for (const [id, result] of traceOverloadCurrents(powerEdges, overloads, currentLoads, unsupportedTransfers)) {
    const p = properties.get(id)!;
    p.runtimeLoadCurrentA = result.currentA;
    p.runtimeCurrentError = result.error ?? "";
    for (let index = 0; index < 3; index++) p[`runtimePhase${index + 1}CurrentA`] = result.phaseCurrentsA[index] ?? 0;
  }
  return document.components.flatMap((component) => {
    const definition = catalog.get(component.definitionId);
    if (!definition) return [];
    if (document.id === "reference-dol-motor-starter" && definition.simulationModelId === "contactor-dol-v1") return [];
    const active = properties.get(component.id) ?? component.properties;
    if (definition.simulationModelId === "safety-phase-failure") {
      const inputs = ["l1", "l2", "l3"];
      if (active.requireWiredPhases === true || inputs.some((terminal) => wiredTerminals.has(endpointKey(component.id, terminal)))) {
        const { feeds, valid, validFrequency } = threePhaseSupply(component.id, inputs);
        inputs.forEach((terminal, index) => { active[terminal] = feeds[index].length === 1; });
        active.runtimePhaseSupplyValid = valid && validFrequency;
        active.runtimePhaseFrequencyMismatch = valid && !validFrequency;
      }
    }
    if (definition.simulationModelId === "power-junction") active.connectedConductors = document.wires.filter((wire) => wire.from.componentId === component.id || wire.to.componentId === component.id).length;
    if (definition.simulationModelId === "six-terminal-windings") {
      const contacts = document.components.filter((item) => ["catalog-motor-starter", "contactor-dol-v1"].includes(definitionsByComponent.get(item.id)?.simulationModelId ?? "") && properties.get(item.id)?.energized === true).flatMap((item) => ["l1", "l2", "l3"].map((phase): [{ componentId: string; terminalId: string }, { componentId: string; terminalId: string }] => [{ componentId: item.id, terminalId: `${phase}-in` }, { componentId: item.id, terminalId: `${phase}-out` }]));
      active.connection = windingConnection(document, component.id, contacts);
      const feeds = ["u1", "v1", "w1"].map((terminal) => [...(powered.get(endpointKey(component.id, terminal)) ?? [])]);
      const supplied = feeds.every((feed) => feed.length === 1) && new Set(feeds.flat()).size === 3;
      const sourceIds = feeds.flat().map((feed) => feed.slice(0, feed.lastIndexOf(":")));
      active.lineVoltageV = supplied && new Set(sourceIds).size === 1 ? Number(properties.get(sourceIds[0])?.nominalVoltageV ?? 0) : 0;
    }
    const output = evaluateFunctionalModel(definition.simulationModelId, active);
    return output ? [{ componentId: component.id, reference: component.reference, modelId: definition.simulationModelId, output, evaluatedProperties: { ...active } }] : [];
  });
}


