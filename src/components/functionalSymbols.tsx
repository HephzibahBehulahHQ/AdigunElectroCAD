import { loadCellBridgeGridLeads } from "../catalog/hbkLoadCellCatalog";
import { encoderGridTerminalPosition } from "../catalog/omronEncoderCatalog";
import { festoValveGridLeads } from "../catalog/festoValveCatalog";
import type { ComponentInstance } from "../types/electrical";
import { sm1223Connectors, sm1223GridPosition, sm1223SymbolId } from "../catalog/siemensSm1223";
import { catalogById } from "../catalog/dolCatalog";
import { gridBreakerLeadReach, gridBreakerPolePitch, numberedBreakerPoleOffset } from "../catalog/numberedBreakerPoles";
import { busbarTerminals, gridTieTerminals, inverterTerminals, renewableDcTerminals } from "../catalog/functionalCatalog";
import { fusePoleClosed, gridTieClosed } from "../simulation/industrialDevices";
import { controlTerminalOffset, gridIndicatorLampReach, gridPilzRelayPin, gridStarterPoleXs, gridStarterMainReach, gridStarterCoilOffset, gridStarterCoilY, gridStarterAuxReach, gridStarterAuxPitch, gridDcSupplyPins, gridSolenoidPins, gridVfdPin, gridFeedThroughReach, gridTimerPins, gridPlcDigitalIoPins, gridSelectorSwitchReach, gridInterfaceRelayPin, gridFourWireBridgePins, gridWindowCtTerminalOffset, gridM12PinOffset, gridDoubleLevelReach, gridDoubleLevelOffset, gridTemperatureProbeReach, gridTransformerReach, gridTransformerTerminalOffset, gridHydraulicPortReach, gridHydraulicCylinderPortY, wiredMotorGridPin, gridServoMotorPins, gridServoEncoderPins, gridServoEncoderPitch, gridBusbarPin, gridRenewableAcPins, gridRenewableDcPins, gridThreePhaseLoadPins, gridContactorTerminalPosition, gridControlSupplyPins, gridDualMonitoringPins, gridInductionMotorPins, gridLogicBlockPins, gridThreeTerminalControlPins, gridPneumaticControlPins, gridPoweredSensorPins, gridSupplyEarthX, gridSupplyPhasePitch, gridSupplyPhaseReach, panelMeterBodyRadius, powerTerminalOffset } from "../cad/componentGeometry";
import { evaluateFunctionalSignal } from "../simulation/functionalModels";

const mark = "generic-symbol-mark functional-symbol";
const text = "functional-symbol-text";

function poleContactPath(x: number, y: number, closed: boolean, reach = 27) {
  return `M ${x} ${y - reach} V ${y - 12} L ${x + (closed ? 0 : 9)} ${y + (closed ? 8 : 2)}
    M ${x} ${y + 8} V ${y + reach}`;
}

function festoGridLeadPaths(x: number, y: number, fiveWay: boolean) {
  return festoValveGridLeads(fiveWay).map(({ id, from, to }) => {
    const middleX = x + (from.x + to.x) / 2;
    const middleY = y + (from.y + to.y) / 2;
    const bend = from.vertical ? `V ${middleY} H ${x + to.x} V ${y + to.y}` : `H ${middleX} V ${y + to.y} H ${x + to.x}`;
    return <path key={id} data-vovg-grid-lead={id} d={`M ${x + from.x} ${y + from.y} ${bend}`} />;
  });
}

export function hasDedicatedFunctionalSymbol(symbolId: string) {
  return ["pushbutton-no", "pushbutton-nc", "control-supply", "contactor-3p", "breaker", "breaker-3p", "overload", "overload-3p", "supply-ac", "supply-3p", "motor-3p", "motor-3phase", "power-supply", "power-supply-01", "starter", "relay", "fuse", "transformer", "plc-io", "vfd", "timer", "switch", "terminal", "actuator", "meter", "sensor"].includes(symbolId) || symbolId === "motor" || symbolId.startsWith("supply-ac-") || (symbolId.startsWith("motor-") && !symbolId.startsWith("motor-ac-")) || symbolId.startsWith("breaker-") || symbolId.startsWith("starter-") || symbolId.startsWith("relay-") || symbolId.startsWith("fuse-") || symbolId.startsWith("transformer-") || symbolId.startsWith("plc-io-") || symbolId.startsWith("vfd-") || symbolId.startsWith("timer-") || symbolId.startsWith("switch-") || symbolId.startsWith("terminal-") || symbolId.startsWith("actuator-") || symbolId.startsWith("meter-") || /^(logic|sensor|signal|pneumatic|hydraulic|hvac|solar|safety|panel|cable|user)-/.test(symbolId);
}

export function FunctionalSymbol({ symbolId, x, y, properties = {}, componentName, showIndicatorTerminalLabels = true, schematicLayout, hasNcAuxiliary = false, hasBreakerFeedback = false }: { symbolId: string; x: number; y: number; properties?: Record<string, string | number | boolean>; componentName?: string; showIndicatorTerminalLabels?: boolean; schematicLayout?: ComponentInstance["schematicLayout"]; hasNcAuxiliary?: boolean; hasBreakerFeedback?: boolean }) {
  const disconnector = /^switch-disconnector-([1-4])p$/.exec(symbolId);
  if (disconnector) {
    const poles = Number(disconnector[1]);
    const closed = properties.closed === true;
    const grid = schematicLayout === "grid-breaker";
    const offsets = Array.from({ length: poles }, (_, index) => numberedBreakerPoleOffset(poles, index, grid ? gridBreakerPolePitch : undefined));
    return <g className={mark} aria-label={`${poles}-pole switch-disconnector, ${closed ? "closed" : "open"}`} data-state={closed ? "closed" : "open"}>
      {poles > 1 && <path d={`M ${x + offsets[0]} ${y - 7} H ${x + offsets.at(-1)!}`} strokeDasharray="3 4" data-mechanical-link="" />}
      {offsets.map(offset => <path key={offset} data-disconnector-contact="" d={poleContactPath(x + offset, y, closed, grid ? gridBreakerLeadReach : undefined)} />)}
    </g>;
  }
  const cy = y - 13;
  if (!hasDedicatedFunctionalSymbol(symbolId)) return null;

  if (symbolId === "power-supply" || symbolId === "power-supply-01") {
    const definition = catalogById.get("iec.dc-control-supply.01")!;
    return <g className={mark} aria-label="Siemens SITOP PSU100C 24 V DC power supply">
      <rect x={x - 29} y={y - 25} width="58" height="62" rx="4" />
      {definition.terminals.map(({ id, position }) => {
        const offset = schematicLayout === "grid-dc-supply" ? gridDcSupplyPins[id] : position ?? controlTerminalOffset(definition.simulationModelId, id)!;
        return <path key={id} data-supply-lead={id} d={`M ${x + offset.x} ${y + offset.y} H ${x + Math.sign(offset.x) * 29}`} />;
      })}
      <path d={`M ${x - 16} ${y + 3} H ${x + 16} M ${x - 8} ${y - 5} H ${x + 8} M ${x} ${y - 11} V ${y + 1}`} />
      <text x={x} y={y + 20} textAnchor="middle" className={text}>DC</text>
    </g>;
  }
  if (symbolId === "control-supply") return <g className={mark} aria-label="Isolated AC control supply">
    {(["line", "neutral"] as const).map((id, index) => {
      const offset = schematicLayout === "grid-control-supply" ? gridControlSupplyPins[id] : controlTerminalOffset("control-supply-v1", id)!;
      return <path key={id} data-ac-supply-lead={id} d={`M ${x + offset.x} ${y + offset.y} H ${x + 24} V ${cy + (index === 0 ? -5 : 5)} H ${x + 12}`} />;
    })}
    <circle cx={x} cy={cy} r="13" />
    <path d={`M ${x - 9} ${cy} Q ${x - 4} ${cy - 12} ${x} ${cy} T ${x + 9} ${cy}`} />
  </g>;
  if (symbolId === "user-indicator-lamp") {
    const onGrid = schematicLayout === "grid-indicator-lamp";
    const center = onGrid ? y : cy;
    const reach = onGrid ? gridIndicatorLampReach : 32;
    const color = typeof properties.color === "string" && /^#[0-9a-f]{6}$/i.test(properties.color) ? properties.color : "#64748b";
    const terminal1 = typeof properties.terminalLabel1 === "string" ? properties.terminalLabel1.slice(0, 8) : "T1";
    const terminal2 = typeof properties.terminalLabel2 === "string" ? properties.terminalLabel2.slice(0, 8) : "T2";
    const lit = properties.runtimeLampLit === true;
    return <g className={mark} aria-label={lit ? "Indicator lamp lit" : "Indicator lamp off"}><path d={`M ${x - reach} ${center} H ${x - 12} M ${x + 12} ${center} H ${x + reach}`} /><circle cx={x} cy={center} r="12" fill={color} fillOpacity={lit ? 1 : .32} /><path d={`M ${x - 6} ${center - 6} L ${x + 6} ${center + 6} M ${x - 6} ${center + 6} L ${x + 6} ${center - 6}`} />{showIndicatorTerminalLabels && <><text x={x - 24} y={center + 24} textAnchor="middle" className={text} textLength="32" lengthAdjust="spacingAndGlyphs">{terminal1}</text><text x={x + 24} y={center + 24} textAnchor="middle" className={text} textLength="32" lengthAdjust="spacingAndGlyphs">{terminal2}</text></>}</g>;
  }
  if (symbolId === "supply-ac" || symbolId === "supply-3p" || symbolId.startsWith("supply-ac-")) {
    const referenceSupply = symbolId === "supply-3p";
    const lead = referenceSupply ? -1 : 1;
    const grid = schematicLayout === "grid-three-phase-supply";
    const phaseOffset = grid ? gridSupplyPhasePitch : referenceSupply ? 24 : 32;
    const terminalY = y + (grid ? lead * gridSupplyPhaseReach : referenceSupply ? -35 : 27);
    return <g className={mark} aria-label="Three-phase AC supply">
      {[-phaseOffset, 0, phaseOffset].map(offset => <path key={offset} d={`M ${x + offset} ${terminalY} V ${y + lead * 12}`} />)}
      <rect x={x - phaseOffset - 6} y={y - 12} width={phaseOffset * 2 + 12} height="24" />
      <text x={x} y={y + 4} textAnchor="middle" className={text}>3~</text>
      <path d={`M ${x + (grid ? gridSupplyEarthX : 47)} ${y} H ${x + phaseOffset + 6}`} />
    </g>;
  }
  function wiredMotorLeads(definitionId: string) {
    if (schematicLayout !== "grid-wired-motor") return null;
    return catalogById.get(definitionId)?.terminals.map(({ id, position }) => {
      if (!position) return null;
      const pin = wiredMotorGridPin(position);
      const bendX = Math.sign(pin.x) * 52;
      return <path key={id} data-wired-motor-lead={id} d={`M ${pin.x} ${pin.y} H ${bendX} V ${position.y} H ${position.x}`} />;
    });
  }
  if (symbolId === "motor-bodine-psc") return <g className={mark} aria-label="Bodine single-phase PSC gearmotor" transform={`translate(${x} ${y})`}>
    {wiredMotorLeads("bodine.34r-wx.1025")}
    <circle r={22} fill="none" />
    <path d="M -47 -16 H -15 M -47 0 H -22 M -47 16 H -15 M 22 0 H 47" />
    <text x={0} y={-2} textAnchor="middle" className={text}>M</text>
    <text x={0} y={11} textAnchor="middle" className={text}>1~</text>
  </g>;
  if (symbolId === "motor-bodine-pmdc") return <g className={mark} aria-label="Bodine permanent-magnet DC motor" transform={`translate(${x} ${y})`}>
    {wiredMotorLeads("bodine.24a.0044")}
    <circle r={21} fill="none" />
    <path d="M -47 -12 H -17 M -47 12 H -17 M 21 0 H 47 M -7 7 H 7 M -7 11 H -4 M -1 11 H 2 M 5 11 H 7" />
    <text x={0} y={1} textAnchor="middle" className={text}>M</text>
  </g>;
  if (schematicLayout === "grid-servo") return <g className={mark} aria-label="SureServo2 motor and absolute encoder" transform={`translate(${x} ${y})`}>
    <circle cx={-13} r={19} fill="none" />
    {Object.entries(gridServoMotorPins).map(([id, pinY], index) => <path key={id} data-servo-lead={id}
      d={`M -60 ${pinY} H -43 V ${[-16, -8, 8, 16][index]} H ${index === 0 || index === 3 ? -24 : -30}`} />)}
    <path d="M 6 0 H 18" />
    <rect x={18} y={-66} width={17} height={132} rx={3} fill="none" />
    {gridServoEncoderPins.map((id, index) => {
      const pinY = (index - 3) * gridServoEncoderPitch;
      return <path key={id} data-servo-lead={id} d={`M 60 ${pinY} H 35`} />;
    })}
    <text x={-13} y={4} textAnchor="middle" className={text}>M</text>
    <text x={26} y={4} textAnchor="middle" className={text}>E</text>
  </g>;
  if (symbolId === "motor-sureservo2-absolute") return <g className={mark} aria-label="SureServo2 motor and absolute encoder" transform={`translate(${x} ${y})`}>
    <circle cx={-13} r={19} fill="none" />
    <path d="M -47 -27 H -24 V -16 M -47 -9 H -30 M -47 9 H -30 M -47 27 H -24 V 16 M 6 0 H 18" />
    <rect x={18} y={-43} width={17} height={86} rx={3} fill="none" />
    {[-39, -26, -13, 0, 13, 26, 39].map((pinY) => <path key={pinY} d={`M 35 ${pinY} H 47`} />)}
    <text x={-13} y={4} textAnchor="middle" className={text}>M</text>
    <text x={26} y={4} textAnchor="middle" className={text}>E</text>
  </g>;
  if (symbolId === "motor-stepper-bipolar") return <g className={mark} aria-label="Four-wire bipolar stepper motor" transform={`translate(${x} ${y})`}>
    {wiredMotorLeads("motor.stepper-bipolar-four-wire")}
    <circle r={25} fill="none" />
    {[-13, 13].map((phaseY) => <path key={phaseY} transform={`translate(0 ${phaseY}) scale(1 ${phaseY < 0 ? 1 : -1})`}
      d="M -47 0 H -12 q 4 -9 8 0 q 4 -9 8 0 q 4 -9 8 0 H 47" />)}
    <text x={0} y={4} textAnchor="middle" className={text}>M</text>
  </g>;
  if (symbolId === "motor-01" || symbolId === "motor" || symbolId === "motor-3p" || symbolId === "motor-3phase" || (symbolId.startsWith("motor-") && !symbolId.startsWith("motor-ac-"))) {
    const identifiedMotor = "Siemens SIMOTICS GP 1LE1003-1CB23-4AA4, 7.5 kW, 400 V delta, 14.3 A, 4-pole induction motor";
    const name = componentName?.startsWith("Generic ") ? `${componentName}, three-phase induction motor` : componentName?.startsWith("Siemens SIMOTICS") ? identifiedMotor : componentName ?? (symbolId === "motor-01" ? identifiedMotor : "Three-phase induction motor");
    const modelId = symbolId === "motor-3p" ? "induction-motor-educational-v1" : "catalog-induction-motor";
    return <g className={mark} aria-label={name}>
      {(["u1", "v1", "w1"] as const).map((id, index) => {
        const terminal = schematicLayout === "grid-induction-motor" ? gridInductionMotorPins[id] : powerTerminalOffset(modelId, id)!;
        const rimX = [-12, 0, 12][index];
        const rimY = rimX === 0 ? -20 : -16;
        return <path key={id} data-motor-lead={id} d={`M ${x + terminal.x} ${y + terminal.y} V ${y - 23} L ${x + rimX} ${y + rimY}`} />;
      })}
      <path data-motor-lead="pe" d={`M ${x + (schematicLayout === "grid-induction-motor" ? gridInductionMotorPins.pe.x : powerTerminalOffset(modelId, "pe")!.x)} ${y} H ${x + 20}`} />
      <circle cx={x} cy={y} r="20" />
      <text x={x} y={y - 1} textAnchor="middle" className={text}>M</text>
      <text x={x} y={y + 13} textAnchor="middle" className={text}>3~</text>
    </g>;
  }
  if (symbolId === "meter" || symbolId.startsWith("meter-")) {
    const kind = typeof properties.measurementKind === "string" ? properties.measurementKind : "Voltage";
    const units: Record<string, string> = { Voltage: "V", Current: "A", Power: "W", Frequency: "Hz" };
    const unit = units[kind] ?? "";
    const reading = Number(properties.measuredValue ?? 0);
    const faulted = Boolean(properties.runtimeSignalError);
    const maximum = Math.max(0.001, Number(properties.scaleMaximum ?? 100));
    const ratio = Math.max(0, Math.min(1, reading / maximum));
    const angle = (-140 + ratio * 100) * Math.PI / 180;
    const needleX = x + Math.cos(angle) * 11, needleY = y + Math.sin(angle) * 11;
    return <g className={mark} aria-label={`Digital panel meter, ${kind}, ${!faulted && Number.isFinite(reading) ? reading.toFixed(Math.abs(reading) < 1 ? 3 : 1) : "invalid"} ${unit}`}>
      {(["supply", "common", "signal"] as const).map((terminalId) => {
        const offset = schematicLayout === "grid-panel-meter" ? gridPoweredSensorPins[terminalId] : controlTerminalOffset("catalog-panel-meter", terminalId)!;
        const rimX = Math.sqrt(panelMeterBodyRadius ** 2 - offset.y ** 2) * Math.sign(offset.x);
        return <path key={terminalId} d={`M ${x + offset.x} ${y + offset.y} H ${x + rimX}`} />;
      })}
      <circle cx={x} cy={y} r={panelMeterBodyRadius} />
      <path d={`M ${x - 13} ${y + 9} A 16 16 0 0 1 ${x + 13} ${y + 9}`} />
      {faulted ? <path d={`M ${x - 4} ${y - 5} l 8 8 m 0 -8 l -8 8`} /> : <path d={`M ${x} ${y + 5} L ${needleX} ${needleY}`} />}
      <circle cx={x} cy={y + 5} r="2" />
      <text x={x} y={y + 19} textAnchor="middle" className={text}>{unit}</text>
    </g>;
  }
  if (symbolId === "sensor" || symbolId === "sensor-omron-e2e-m12" || /^sensor-\d+$/.test(symbolId)) return <g className={mark}
    aria-label={symbolId === "sensor-omron-e2e-m12" ? "Omron inductive proximity sensor with M12 pins 1, 3 and 4" : "Inductive proximity sensor with +24V, SIG and 0V terminals"}>
    <rect x={x - 24} y={y - (schematicLayout === "grid-proximity" ? 26 : 18)} width="48" height={schematicLayout === "grid-proximity" ? 52 : 36} rx="3" />
    {(["supply", "common", "signal"] as const).map((terminalId) => {
      const offset = schematicLayout === "grid-proximity" ? gridPoweredSensorPins[terminalId] : controlTerminalOffset("catalog-proximity-sensor", terminalId)!;
      return <path key={terminalId} data-proximity-lead={terminalId} d={`M ${x + offset.x} ${y + offset.y} H ${x + Math.sign(offset.x) * 24}`} />;
    })}
    <path d={`M ${x - 4} ${y - 6} Q ${x + 5} ${y} ${x - 4} ${y + 6} M ${x + 3} ${y - 10} Q ${x + 17} ${y} ${x + 3} ${y + 10}`} />
    <circle cx={x - 13} cy={y} r="3" />
  </g>;
  if (symbolId === "actuator" || symbolId.startsWith("actuator-")) {
    const energized = properties.energized === true;
    const plunger = energized ? x + 24 : x + 10;
    const spring = properties.returnSpring === true;
    return <g className={mark} aria-label={`Solenoid actuator, ${energized ? "energized" : "de-energized"}`} data-state={energized ? "energized" : "idle"}>
      {(["a1", "a2"] as const).map((terminalId) => {
        const offset = controlTerminalOffset("catalog-solenoid-actuator", terminalId)!;
        const pin = schematicLayout === "grid-solenoid" ? gridSolenoidPins[terminalId] : offset;
        const bend = pin === offset ? "" : `H ${x - 40} V ${y + offset.y} `;
        return <path key={terminalId} d={`M ${x + pin.x} ${y + pin.y} ${bend}H ${x - 24}`} />;
      })}
      <rect x={x - 24} y={y - 17} width="24" height="34" rx="2" />
      <path d={`M ${x - 20} ${y - 10} q 16 5 0 10 q -16 5 0 10 M ${x} ${y} H ${plunger} M ${plunger} ${y - 8} V ${y + 8}${spring ? ` M ${x + 27} ${y - 10} l 4 5 l -8 5 l 8 5 l -4 5` : ""}`} />
    </g>;
  }
  const terminalBlockOnGrid = schematicLayout === "grid-terminal-block";
  const matingPinOffset = terminalBlockOnGrid ? gridM12PinOffset : 22;
  if (symbolId === "terminal-m12-male-5") return <g className={mark} aria-label="Five-pin M12 male mating face">
    <path data-connector-key="" d={`M ${x - 6} ${y + 38} A 39 39 0 1 1 ${x + 6} ${y + 38} v -6 h -12 z`} />
    {[[-1, 1], [1, 1], [1, -1], [-1, -1], [0, 0]].map(([dx, dy], index) =>
      <circle key={index} data-connector-pin={index + 1} cx={x + dx * matingPinOffset} cy={y + dy * matingPinOffset} r={3} />)}
  </g>;
  if (symbolId === "terminal-double-level") {
    const reach = terminalBlockOnGrid ? gridDoubleLevelReach : 42;
    const pitch = terminalBlockOnGrid ? gridDoubleLevelOffset : 14;
    return <g className={mark} aria-label="Double-level terminal with isolated upper and lower conductors">
      {[-pitch, pitch].map(offset => <g key={offset} data-terminal-level={offset < 0 ? "upper" : "lower"}>
        <path d={`M ${x - reach} ${y + offset} h ${2 * reach}`} />
        <circle cx={x} cy={y + offset} r={3} fill="currentColor" />
      </g>)}
    </g>;
  }
  if (symbolId === "terminal-power-junction") return <g className={mark} aria-label="Common power conductor junction">
    <circle data-power-junction="" cx={x} cy={y} r={4} fill="currentColor" />
  </g>;
  if (symbolId === "terminal" || symbolId.startsWith("terminal-")) {
    const connected = properties.continuityClosed !== false;
    const reach = schematicLayout === "grid-feed-through" ? gridFeedThroughReach : 47;
    return <g className={mark} aria-label={`Feed-through terminal block, ${connected ? "connected" : "open"}`} data-state={connected ? "connected" : "open"}>
      <path data-terminal-block-lead="1" d={`M ${x - reach} ${y} H ${x - 22}`} />
      <path data-terminal-block-lead="2" d={`M ${x + reach} ${y} H ${x + 22}`} />
      <rect x={x - 22} y={y - 15} width="44" height="30" rx="2" />
      <path d={connected ? `M ${x - 22} ${y} H ${x + 22}` : `M ${x - 22} ${y} H ${x - 4} M ${x + 4} ${y} H ${x + 22}`} />
      <circle cx={x} cy={y - 7} r="3" />
    </g>;
  }
  if (symbolId === "switch" || symbolId.startsWith("switch-")) {
    const reach = schematicLayout === "grid-selector-switch" ? gridSelectorSwitchReach : 47;
    const closed = properties.closed === true;
    const form = properties.contactForm === "NC" ? "normally closed" : "normally open";
    const positions = Math.max(2, Math.min(4, Number(properties.positions) || 2));
    return <g className={mark} aria-label={`Maintained selector switch, ${form}, ${positions} positions, ${closed ? "closed" : "open"}`} data-state={closed ? "closed" : "open"}>
      <path d={`M ${x - reach} ${y} H ${x - 12} M ${x + 12} ${y} H ${x + reach} M ${x} ${y - 16} V ${y - 27}`} />
      <path data-selector-contact="" d={`M ${x - 12} ${y} ${closed ? `H ${x + 12}` : `L ${x + 4} ${y - 11}`}`} />
      <circle cx={x} cy={y - 16} r="4" />
      {Array.from({ length: positions }, (_, index) => {
        const angle = (-45 + index * (90 / (positions - 1))) * Math.PI / 180;
        const x1 = x + Math.sin(angle) * 12, y1 = y - 16 - Math.cos(angle) * 12;
        const x2 = x + Math.sin(angle) * 16, y2 = y - 16 - Math.cos(angle) * 16;
        return <path key={index} d={`M ${x1} ${y1} L ${x2} ${y2}`} />;
      })}
    </g>;
  }
  if (symbolId === "timer" || symbolId.startsWith("timer-")) {
    const onGrid = schematicLayout === "grid-timer";
    const pin = (id: keyof typeof gridTimerPins) => onGrid ? gridTimerPins[id] : controlTerminalOffset("catalog-on-delay-timer", id)!;
    const contactReach = onGrid ? 20 : 12;
    const energized = properties.energized === true;
    const timingComplete = energized && Number(properties.elapsedSeconds ?? 0) >= Number(properties.delaySeconds ?? Infinity);
    return <g className={mark} aria-label={`On-delay timer, ${timingComplete ? "timed contact made" : energized ? "timing" : "de-energized"}`} data-state={timingComplete ? "timed" : energized ? "timing" : "idle"}>
      <path data-timer-lead="a1" d={`M ${x + pin("a1").x} ${y + pin("a1").y} H ${x - 38}`} />
      <path data-timer-lead="a2" d={`M ${x + pin("a2").x} ${y + pin("a2").y} H ${x - 38}`} />
      <rect x={x - 38} y={y - (onGrid ? 24 : 15)} width="16" height={onGrid ? 48 : 30} rx="2" />
      <path d={`M ${x - 35} ${y - 9} q 10 4 0 8 q -10 4 0 8`} />
      <circle cx={x - 1} cy={y - 10} r="11" />
      <path d={`M ${x - 1} ${y - 10} V ${y - 16} M ${x - 1} ${y - 10} L ${x + 5} ${y - 7}`} />
      <path data-timer-lead="15" d={`M ${x} ${y + pin("15").y} V ${y + 5} H ${x + 8}`} />
      <path data-timer-lead="16" d={`M ${x + pin("16").x} ${y + pin("16").y} H ${x + 24}`} />
      <path data-timer-lead="18" d={`M ${x + pin("18").x} ${y + pin("18").y} H ${x + 24}`} />
      <path d={`M ${x + 8} ${y + 5} L ${x + 24} ${y + (timingComplete ? contactReach : -contactReach)}`} />
    </g>;
  }
  if (symbolId === "vfd" || symbolId.startsWith("vfd-")) return <g className={mark} aria-label="Variable-frequency drive with three-phase input and U/V/W output">
    <rect x={x - 30} y={y - 22} width="60" height="44" rx="2" />
    {["l1-in", "l2-in", "l3-in", "u1", "v1", "w1", "pe"].map((terminalId) => {
      const offset = (schematicLayout === "grid-vfd" ? gridVfdPin(terminalId) : powerTerminalOffset("catalog-variable-frequency-drive", terminalId))!;
      const lead = terminalId === "pe" ? `V ${y + 22}` : `H ${x + Math.sign(offset.x) * 30}`;
      return <path key={terminalId} data-vfd-lead={terminalId} d={`M ${x + offset.x} ${y + offset.y} ${lead}`} />;
    })}
    <path d={`M ${x} ${y - 17} V ${y + 17}`} />
    <text x={x - 15} y={y + 5} textAnchor="middle" className={text}>~</text>
    <text x={x + 15} y={y + 5} textAnchor="middle" className={text}>f</text>
  </g>;
  if (symbolId === sm1223SymbolId) return <g className={mark} aria-label="SM 1223 digital module, eight inputs and eight transistor outputs">
    <rect x={x - 156} y={y - 35} width={312} height={70} />
    <text x={x} y={y + 4} className={text} textAnchor="middle">SM 1223 · 8 DI / 8 DQ</text>
    {sm1223Connectors.map(({ name, title, terminals }) => {
      const pinPosition = ({ position }: (typeof terminals)[number]) =>
        schematicLayout === "grid-sm1223" ? sm1223GridPosition(position!) : position!;
      const first = pinPosition(terminals[0]);
      const last = pinPosition(terminals[terminals.length - 1]);
      const edge = first.y < 0 ? -35 : 35;
      return <g key={name} data-io-connector={name}>
        <text x={x + (first.x + last.x) / 2} y={y + (edge < 0 ? -19 : 25)} className={text} textAnchor="middle">{name} · {title}</text>
        {terminals.map(terminal => {
          const { id, label } = terminal;
          const position = pinPosition(terminal);
          const active = /^I[0-7]$/.test(label) && String(properties.runtimeDigitalInputs ?? "").split(", ").includes(label);
          return <path key={id} d={`M ${x + position.x} ${y + edge} V ${y + position.y}`}
            data-active-input={active ? label : undefined} aria-label={active ? `${label} active at nominal 24 V DC` : undefined}
            style={active ? { stroke: "#15803d", strokeWidth: 4 } : undefined} />;
        })}
      </g>;
    })}
  </g>;
  if (schematicLayout === "grid-plc-digital-io") return <g className={mark} aria-label="PLC digital I/O module">
    <rect x={x - 28} y={y - 46} width={56} height={92} rx={2} />
    <path d={`M ${x} ${y - 46} V ${y + 46}`} />
    {Object.entries(gridPlcDigitalIoPins).map(([id, pin]) => {
      const lead = id === "common" ? `V ${y + 46}` : `H ${x + Math.sign(pin.x) * 28}`;
      return <path key={id} data-plc-io-lead={id} d={`M ${x + pin.x} ${y + pin.y} ${lead}`} />;
    })}
    <text x={x - 14} y={y - 18} textAnchor="middle" className={text}>DI</text>
    <text x={x - 14} y={y + 24} textAnchor="middle" className={text}>AI</text>
    <text x={x + 14} y={y + 4} textAnchor="middle" className={text}>DQ</text>
  </g>;
  if (symbolId === "plc-io" || symbolId.startsWith("plc-io-")) return <g className={mark} aria-label="PLC digital and analog I/O module">
    <rect x={x - 25} y={y - 29} width="50" height="58" rx="2" />
    <path d={`M ${x} ${y - 29} V ${y + 29} M ${x - 25} ${y} H ${x}`} />
    {["in-0", "in-1", "ai-0", "ai-1", "out-0", "out-1", "common"].map((terminalId) => {
      const offset = controlTerminalOffset("catalog-plc-digital-io", terminalId)!;
      return <path key={terminalId} d={`M ${x + offset.x} ${y + offset.y} H ${x + Math.sign(offset.x) * 25}`} />;
    })}
    <text x={x - 12} y={y - 11} textAnchor="middle" className={text}>I</text>
    <text x={x - 12} y={y + 18} textAnchor="middle" className={text}>AI</text>
    <text x={x + 12} y={y + 4} textAnchor="middle" className={text}>Q</text>
  </g>;
  if (symbolId === "transformer" || symbolId.startsWith("transformer-")) {
    return <g className={mark} aria-label="Transformer with primary and secondary windings">
      {([{ side: "primary", sign: -1, volts: properties.primaryVoltageV },
        { side: "secondary", sign: 1, volts: properties.secondaryVoltageV }] as const).map(({ side, sign, volts }) => {
        const windingX = x + sign * 8;
        const bendX = x + sign * 25;
        const onGrid = schematicLayout === "grid-transformer";
        const terminalX = x + sign * (onGrid ? gridTransformerReach : 47);
        const pitch = onGrid ? gridTransformerTerminalOffset : 12;
        const turns = Array.from({ length: 6 }, () => `q ${sign * 20} 4 0 8`).join(" ");
        return <g key={side} data-transformer-winding={side}>
          <path d={`M ${terminalX} ${y - pitch} H ${bendX} V ${y - 24} H ${windingX} ${turns} H ${bendX} V ${y + pitch} H ${terminalX}`}
            data-winding-start={sign < 0 ? "p1" : "s1"} data-winding-end={sign < 0 ? "p2" : "s2"} />
          {typeof volts === "number" && volts > 0 && <text x={x + sign * 27} y={y - 30} textAnchor="middle" className={text}>{volts} V</text>}
        </g>;
      })}
      <path data-transformer-core="" d={`M ${x - 2} ${y - 27} V ${y + 27} M ${x + 2} ${y - 27} V ${y + 27}`} />
    </g>;
  }
  if (symbolId === "fuse" || symbolId.startsWith("fuse-")) {
    const onGrid = schematicLayout === "grid-fuse";
    const pitch = onGrid ? gridBreakerPolePitch : 32;
    const reach = onGrid ? gridBreakerLeadReach : 27;
    const poles = (["l1", "l2", "l3"] as const).map((phase, index) => ({
      phase, offset: (index - 1) * pitch, closed: fusePoleClosed(properties, phase),
    }));
    const healthy = poles.every(({ closed }) => closed);
    return <g className={mark} aria-label={`Three-pole fuse switch, ${healthy ? "healthy" : "fuse open"}`} data-state={healthy ? "healthy" : "open"}>
      {poles.map(({ phase, offset, closed }) => <g key={phase} data-fuse-pole={phase} data-state={closed ? "closed" : "open"}>
        <path d={`M ${x + offset} ${y - reach} V ${y - 10} M ${x + offset} ${y + 10} V ${y + reach}`} />
        <rect x={x + offset - 5} y={y - 10} width="10" height="20" />
        <path data-fuse-element="" d={closed
          ? `M ${x + offset} ${y - 10} V ${y + 10}`
          : `M ${x + offset} ${y - 10} V ${y - 3} M ${x + offset} ${y + 3} V ${y + 10}`} />
      </g>)}
    </g>;
  }
  if (symbolId === "relay" || symbolId.startsWith("relay-")) {
    const onGrid = schematicLayout === "grid-finder-relay" || schematicLayout === "grid-interface-relay";
    const relayPin = (id: string) => onGrid ? gridInterfaceRelayPin(id)! : controlTerminalOffset("catalog-interface-relay", id)!;
    const contacts = symbolId === "relay-finder-3851" ? 1 : Math.max(1, Math.min(3, Number(properties.changeoverContacts) || 1));
    const energized = properties.energized === true;
    return <g className={mark} aria-label={`Interface relay with ${contacts} changeover contact${contacts === 1 ? "" : "s"}, ${energized ? "energized" : "de-energized"}`} data-state={energized ? "energized" : "de-energized"}>
      <rect x={x - 43} y={y - (onGrid ? 24 : 15)} width="9" height={onGrid ? 48 : 30} rx="2" />
      <path d={`M ${x - 40} ${y - 8} q 5 4 0 8 q -5 4 0 8`} />
      {["a1", "a2"].map((terminalId) => {
        const offset = relayPin(terminalId);
        return <path key={terminalId} data-relay-lead={terminalId} d={`M ${x + offset.x} ${y + offset.y} H ${x - 43}`} />;
      })}
      {Array.from({ length: contacts }, (_, index) => {
        const [common, nc, no] = [1, 2, 4].map(pin => relayPin(`${index + 1}${pin}`));
        const pivotX = x + common.x;
        const ncTip = x + nc.x + 5;
        const noTip = x + no.x - 5;
        return <g key={index}>
          <path data-relay-lead={`${index + 1}1`} d={`M ${pivotX} ${y + common.y} V ${y - 2}`} />
          <path data-relay-lead={`${index + 1}2`} d={`M ${x + nc.x} ${y + nc.y} V ${y + 17} H ${ncTip}`} />
          <path data-relay-lead={`${index + 1}4`} d={`M ${x + no.x} ${y + no.y} V ${y + 17} H ${noTip}`} />
          <path d={`M ${pivotX} ${y - 2} L ${energized ? noTip : ncTip} ${y + 17}`} />
        </g>;
      })}
    </g>;
  }
  if (symbolId === "breaker" || symbolId === "breaker-3p" || symbolId.startsWith("breaker-")) {
    const closed = properties.closed === true;
    const sourcedPoles = /^breaker-acti9-([1-4])p(n)?$/.exec(symbolId);
    const poles = sourcedPoles ? Number(sourcedPoles[1]) : Number(properties.poles) === 4 ? 4 : 3;
    const grid = schematicLayout === "grid-breaker" || schematicLayout === "grid-standard-breaker";
    const offsets = sourcedPoles || grid ? Array.from({ length: poles }, (_, index) => numberedBreakerPoleOffset(poles, index, grid ? gridBreakerPolePitch : undefined)) : poles === 4 ? [-36, -12, 12, 36] : [-32, 0, 32];
    const poleLabel = sourcedPoles?.[2] ? (poles - 1) + "-pole plus switched neutral" : (poles === 3 ? "Three" : poles) + "-pole";
    return <g className={mark} aria-label={`${poleLabel} circuit breaker, ${closed ? "closed" : "open"}`} data-state={closed ? "closed" : "open"}>
      {poles > 1 && <path d={`M ${x + offsets[0]} ${y - 7} H ${x + offsets.at(-1)!}`} strokeDasharray="3 4" data-mechanical-link="" />}
      {grid && hasBreakerFeedback && <path data-breaker-feedback="" d={`M ${x + offsets.at(-1)! + 12} ${y} H ${x + 80}`} strokeDasharray="2 2" />}
      {offsets.map((offset, index) => {
        const poleX = x + offset;
        const neutral = Boolean(sourcedPoles?.[2]) && index === (properties.neutralSide === "left" ? 0 : poles - 1);
        return <g key={offset} data-pole={neutral ? "neutral" : "protected"}>
          <path data-breaker-contact="" d={poleContactPath(poleX, y, closed, grid ? gridBreakerLeadReach : undefined)} />
          {!neutral && <path d={`M ${poleX - 3} ${y - 22} l 6 6 m -6 0 l 6 -6`} />}
        </g>;
      })}
    </g>;
  }
  if (symbolId === "overload" || symbolId === "overload-3p") {
    const tripped = properties.tripped === true || properties.runtimeThermalTripped === true;
    const contact95Closed = !tripped;
    const contact97Closed = tripped;
    const grid = schematicLayout === "grid-overload";
    const reach = grid ? 40 : 27;
    const auxiliaryReach = grid ? 20 : 12;
    const bodyHalfWidth = grid ? 49 : 41;
    return <g className={mark} aria-label={`Siemens SIRIUS 3RU2126-4AB0 three-pole Class 10 overload relay, 95/96 ${contact95Closed ? "closed" : "open"}, 97/98 ${contact97Closed ? "closed" : "open"}`} data-state={tripped ? "tripped" : "healthy"}>
      <rect x={x - bodyHalfWidth} y={y - 13} width={2 * bodyHalfWidth} height="26" />
      {(grid ? [-40, 0, 40] : [-32, 0, 32]).map(offset => <g key={offset}><path d={`M ${x + offset} ${y - reach} V ${y - 12} M ${x + offset} ${y - 12} L ${x + offset - 5} ${y - 7} L ${x + offset + 5} ${y - 2} L ${x + offset - 5} ${y + 3} L ${x + offset + 5} ${y + 8} L ${x + offset} ${y + 12} V ${y + reach}`} /></g>)}
      {([{ side: -1, pair: "95/96", closed: contact95Closed },
        { side: 1, pair: "97/98", closed: contact97Closed }] as const).map(({ side, pair, closed }) => {
        const anchorX = x + side * (grid ? 60 : 47);
        const bladeX = anchorX - side * 3;
        const openTip = anchorX + side * 5;
        return <path key={pair} data-overload-contact={pair} data-state={closed ? "closed" : "open"} d={closed
          ? `M ${anchorX} ${y - auxiliaryReach} H ${bladeX} V ${y + auxiliaryReach} H ${anchorX}`
          : `M ${anchorX} ${y - auxiliaryReach} H ${bladeX} L ${openTip} ${y - 2} M ${bladeX} ${y + 3} V ${y + auxiliaryReach} H ${anchorX}`} />;
      })}
      <circle cx={x + 19} cy={y + 18} r="3" fill={tripped ? "#c62828" : "#16824a"} aria-label={tripped ? "Tripped" : "Healthy"} />
    </g>;
  }
  if (symbolId === "starter" || symbolId.startsWith("starter-")) {
    const onGrid = schematicLayout === "grid-motor-starter";
    const poles = onGrid ? gridStarterPoleXs : [-24, 0, 24];
    const auxPitch = onGrid ? gridStarterAuxPitch : 12;
    const energized = properties.energized === true;
    return <g className={mark} aria-label={`Siemens SIRIUS 3RT2025-1BB40 contactor, three main poles, one NO auxiliary and one NC auxiliary, ${energized ? "energized" : "de-energized"}`} data-state={energized ? "energized" : "de-energized"}>
      <path d={`M ${x + poles[0]} ${y - 1} H ${x + poles[2]}`} strokeDasharray="3 4" />
      {poles.map(offset => <path key={offset} d={poleContactPath(x + offset, y, energized, onGrid ? gridStarterMainReach : 27)} />)}
      <path d={`M ${x - 16} ${y - 47} H ${x - 12} C ${x - 4} ${y - 59}, ${x - 4} ${y - 35}, ${x} ${y - 47} C ${x + 4} ${y - 59}, ${x + 4} ${y - 35}, ${x + 12} ${y - 47} H ${x + 16}`} />
      {onGrid && [-1, 1].map(side => <path key={side} data-starter-coil-lead={side < 0 ? "a1" : "a2"} d={`M ${x + side * gridStarterCoilOffset} ${y + gridStarterCoilY} V ${y - 47} H ${x + side * 16}`} />)}
      {([{ side: -1, pair: "13/14", closed: energized },
        { side: 1, pair: "21/22", closed: !energized }] as const).map(({ side, pair, closed }) => {
        const terminalX = x + side * (onGrid ? gridStarterAuxReach : 47);
        const pivotX = x + side * 43;
        return <path key={pair} data-starter-auxiliary={pair} data-state={closed ? "closed" : "open"} d={closed
          ? `M ${terminalX} ${y - auxPitch} H ${pivotX} V ${y + auxPitch} H ${terminalX}`
          : `M ${terminalX} ${y - auxPitch} H ${pivotX} L ${x + side * 52} ${y - 2} M ${pivotX} ${y + 3} V ${y + auxPitch} H ${terminalX}`} />;
      })}
    </g>;
  }
  if (symbolId === "contactor-3p") {
    const energized = properties.energized === true;
    const grid = schematicLayout === "grid-contactor";
    const poles = grid ? [1, 2, 3].map(index => gridContactorTerminalPosition(`l${index}-in`)) : undefined;
    const coil = grid ? gridContactorTerminalPosition("a1") : undefined;
    return <g className={mark} aria-label="Three-pole contactor" data-state={energized ? "energized" : "de-energized"}>
      {poles && coil ? <>
        <path d={`M ${x + poles[0].x} ${y - 1} H ${x + poles[2].x}`} strokeDasharray="3 4" data-mechanical-link="" />
        {poles.map(pole => <path key={pole.x} data-contactor-main="" d={poleContactPath(x + pole.x, y, energized, -pole.y)} />)}
        <path data-contactor-coil="" d={`M ${x + coil.x} ${y + coil.y} V ${y - 9} M ${x + coil.x} ${y + 9} V ${y - coil.y}`} />
        <rect x={x + coil.x - 4} y={y - 9} width="8" height="18" />
        {(["13", ...(hasNcAuxiliary ? ["21"] : [])]).map(id => {
          const terminal = gridContactorTerminalPosition("aux-" + id);
          const pinX = x + terminal.x;
          const closed = id === "13" ? energized : !energized;
          return <path key={id} data-contactor-aux={id} data-state={closed ? "closed" : "open"}
            d={`M ${pinX} ${y + terminal.y} V ${y - 5} L ${pinX + (closed ? 0 : -7)} ${y + 5} M ${pinX} ${y + 5} V ${y - terminal.y}`} />;
        })}
      </> : <>
      <path d={`M ${x - 32} ${y - 1} H ${x + 32}`} strokeDasharray="3 4" />
      {[-32, 0, 32].map(offset => <path key={offset} d={poleContactPath(x + offset, y, energized)} />)}
      <path d={`M ${x - 47} ${y - 12} V ${y - 9} M ${x - 47} ${y + 9} V ${y + 12}
        M ${x + 47} ${y - 12} V ${y - 5} L ${x + (energized ? 47 : 42)} ${y + 5}
        M ${x + 47} ${y + 5} V ${y + 12}`} />
      <rect x={x - 51} y={y - 9} width="8" height="18" />
      </>}
    </g>;
  }
  if (schematicLayout === "grid-logic-control") {
    const { in: input, out, common } = gridThreeTerminalControlPins;
    const contact = symbolId === "logic-no" || symbolId === "logic-nc";
    const edge = symbolId.startsWith("logic-edge-");
    const normallyClosed = symbolId === "logic-nc";
    const closed = normallyClosed !== (properties.input === true);
    const label = edge ? (symbolId.endsWith("positive") ? "P" : "N") : symbolId === "logic-set" ? "S" : symbolId === "logic-reset" ? "R" : "";
    return <g className={mark} data-state={contact ? (closed ? "closed" : "open") : undefined}>
      <path data-logic-control-leads="" d={`M ${x + input.x} ${y} H ${x - 16} M ${x + 16} ${y} H ${x + out.x} M ${x} ${y + common.y} V ${y + 18}`} />
      {contact ? <path d={`M ${x - 16} ${y} L ${x + 16} ${y - (closed ? 0 : 13)} M ${x - 5} ${y + 18} H ${x + 5}`} />
        : edge ? <rect x={x - 16} y={y - 18} width="32" height="36" />
        : <path d={`M ${x - 23} ${y - 12} Q ${x - 9} ${y} ${x - 23} ${y + 12} M ${x + 23} ${y - 12} Q ${x + 9} ${y} ${x + 23} ${y + 12} M ${x - 5} ${y + 18} H ${x + 5}`} />}
      {label && <text x={x} y={y + 4} textAnchor="middle" className={text}>{label}</text>}
    </g>;
  }
  if (["pushbutton-no", "pushbutton-nc", "logic-no", "logic-nc"].includes(symbolId)) {
    const button = symbolId.startsWith("pushbutton-");
    const normallyClosed = symbolId.endsWith("-nc");
    const actuated = (button ? properties.pressed : properties.input) === true;
    const closed = normallyClosed !== actuated;
    const state = closed ? "closed" : "open";
    return <g className={mark} data-state={state} aria-label={`${normallyClosed ? "Normally closed" : "Normally open"} ${button ? "pushbutton" : "contact"}, ${state}`}>
      <path d={`M ${x - 47} ${y} H ${x - 11} L ${x + 11} ${y - (closed ? 0 : 13)} M ${x + 11} ${y} H ${x + 47}`} />
      {button ? <path d={`M ${x} ${y - 23} V ${y - 15} M ${x - 8} ${y - 23} H ${x + 8}`} />
        : <path d={`M ${x} ${y + 27} V ${y + 20} M ${x - 4} ${y + 20} H ${x + 4}`} />}
    </g>;
  }
  if (symbolId === "logic-coil" || symbolId === "logic-set" || symbolId === "logic-reset") return <g className={mark}><path d={`M ${x - 28} ${cy} H ${x - 15} M ${x + 15} ${cy} H ${x + 28}`} /><path d={`M ${x - 15} ${cy - 12} Q ${x} ${cy} ${x - 15} ${cy + 12} M ${x + 15} ${cy - 12} Q ${x} ${cy} ${x + 15} ${cy + 12}`} />{symbolId !== "logic-coil" && <text x={x} y={cy + 4} textAnchor="middle" className={text}>{symbolId === "logic-set" ? "S" : "R"}</text>}</g>;
  if (symbolId.startsWith("logic-edge-")) return <g className={mark}><path d={`M ${x - 27} ${cy + 8} H ${x - 6} V ${cy - 9} H ${x + 27}`} />{symbolId.endsWith("positive") ? <path d={`M ${x + 7} ${cy - 18} V ${cy - 5} M ${x + 2} ${cy - 10} L ${x + 7} ${cy - 5} L ${x + 12} ${cy - 10}`} /> : <path d={`M ${x + 7} ${cy + 18} V ${cy + 5} M ${x + 2} ${cy + 10} L ${x + 7} ${cy + 5} L ${x + 12} ${cy + 10}`} />}</g>;
  const gates: Record<string, { label: string; inverted: boolean }> = {
    and: { label: "&", inverted: false },
    or: { label: "≥1", inverted: false },
    not: { label: "1", inverted: true },
    nand: { label: "&", inverted: true },
    nor: { label: "≥1", inverted: true },
    xor: { label: "=1", inverted: false },
  };
  const gate = gates[symbolId.replace(/^logic-(gate-)?/, "")];
  if (schematicLayout === "grid-logic-block") {
    const operation = symbolId.replace(/^logic-(?:comparator-|math-)?/, "");
    const labels: Record<string, string> = {
      "greater-than": ">", "less-than": "<", "equal-to": "=", add: "+", subtract: "−", multiply: "×", divide: "÷",
    };
    const { "in-a": inputA, "in-b": inputB, out, common } = gridLogicBlockPins;
    return <g className={mark} aria-label={operation + (gate ? " logic gate" : " logic operation")}>
      <rect x={x - 24} y={y - 27} width="48" height="54" rx={gate ? 0 : 3} />
      <text x={x} y={y + 4} textAnchor="middle" className={text}>{gate?.label ?? labels[operation]}</text>
      {gate?.inverted && <circle cx={x + 28} cy={y} r={4} />}
      <path data-logic-grid-leads="" d={`M ${x + inputA.x} ${y + inputA.y} H ${x - 24} M ${x + inputB.x} ${y + inputB.y} H ${x - 24}
        M ${x + (gate?.inverted ? 32 : 24)} ${y + out.y} H ${x + out.x} M ${x + common.x} ${y + 27} V ${y + common.y}`} />
    </g>;
  }
  if (gate) return <g className={mark} aria-label={symbolId.replace(/^logic-(gate-)?/, "").toUpperCase() + " logic gate"}>
    <rect x={x - 24} y={y - 22} width="44" height="32" />
    <text x={x - 2} y={y - 2} textAnchor="middle" className={text}>{gate.label}</text>
    {gate.inverted && <circle cx={x + 24} cy={y - 6} r="4" />}
  </g>;
  if (symbolId.startsWith("logic-comparator-")) { const label = symbolId.endsWith("greater-than") ? ">" : symbolId.endsWith("less-than") ? "<" : "="; return <g className={mark}><rect x={x - 22} y={cy - 15} width="44" height="30" rx="3" /><text x={x} y={cy + 6} textAnchor="middle" className={text}>{label}</text></g>; }
  if (symbolId.startsWith("logic-math-")) { const label = symbolId.endsWith("add") ? "+" : symbolId.endsWith("subtract") ? "−" : symbolId.endsWith("multiply") ? "×" : "÷"; return <g className={mark}><rect x={x - 22} y={cy - 15} width="44" height="30" rx="3" /><text x={x} y={cy + 6} textAnchor="middle" className={text}>{label}</text></g>; }

  if (symbolId === "sensor-pt100") return <g className={mark}><rect x={x - 22} y={cy - 12} width="44" height="24" rx="3" /><text x={x} y={cy + 5} textAnchor="middle" className={text}>PT</text></g>;
  const probeOnGrid = schematicLayout === "grid-temperature-probe";
  const probeReach = probeOnGrid ? gridTemperatureProbeReach : 47;
  if (symbolId === "sensor-pt100-two-lead") return <g className={mark} aria-label="Two-lead Pt100 resistance element">
    <rect x={x - 18} y={y - 8} width="36" height="16" />
    <path d={`M ${x - probeReach} ${y} H ${x - 18} M ${x + 18} ${y} H ${x + probeReach} M ${x - 11} ${y + 13} L ${x + 11} ${y - 13} H ${x + 18}`} />
    <text x={x} y={y - 17} textAnchor="middle" className={text}>Pt100</text>
  </g>;
  if (symbolId === "sensor-thermocouple-two-lead") {
    const leadY = probeOnGrid ? y : y - 18;
    const junctionY = leadY + 22;
    return <g className={mark} aria-label="Two-lead thermocouple">
      <path d={`M ${x - probeReach} ${leadY} H ${x - 25} L ${x} ${junctionY} L ${x + 25} ${leadY} H ${x + probeReach}`} />
      <circle cx={x} cy={junctionY} r={3} />
    </g>;
  }
  if (symbolId === "sensor-thermocouple") return <g className={mark}><path d={`M ${x - 24} ${cy - 12} V ${cy + 12} M ${x + 24} ${cy - 12} V ${cy + 12} M ${x - 16} ${cy - 12} L ${x + 16} ${cy + 12}`} /><circle cx={x} cy={cy} r="4" /></g>;
  const gridEncoder = symbolId === "sensor-encoder" && schematicLayout === "grid-powered-sensor";
  if (symbolId === "sensor-flow" || symbolId === "sensor-level" || symbolId === "sensor-vibration" || gridEncoder) {
    const modelId = symbolId === "sensor-level" ? "sensor-level-4-20" : symbolId;
    const label = symbolId === "sensor-flow" ? "Pulse-output flow sensor" : symbolId === "sensor-level" ? "4–20 mA level sensor" : gridEncoder ? "Rotary encoder" : "Vibration sensor";
    const onGrid = schematicLayout === "grid-powered-sensor";
    const center = onGrid ? y : cy;
    const halfHeight = onGrid ? 26 : 20;
    return <g className={mark} aria-label={label}>
      <rect x={x - 30} y={center - halfHeight} width="60" height={halfHeight * 2} rx="3" />
      {(["supply", "signal", "common"] as const).map(id => {
        const offset = onGrid ? gridPoweredSensorPins[id] : controlTerminalOffset(modelId, id)!;
        return <path key={id} data-sensor-lead={id} d={`M ${x + offset.x} ${y + offset.y} H ${x + Math.sign(offset.x) * 30}`} />;
      })}
      {gridEncoder && <>
        <circle cx={x} cy={center} r={14} />
        {[0, 90, 180, 270].map(angle => <path key={angle} d={`M ${x} ${center - 14} V ${center - 8}`} transform={`rotate(${angle} ${x} ${center})`} />)}
        <circle cx={x} cy={center} r={3} />
      </>}
      {symbolId === "sensor-flow" && <><circle cx={x} cy={center} r="13" /><path d={`M ${x - 18} ${center} H ${x + 18} m -7 -6 l 7 6 -7 6`} /></>}
      {symbolId === "sensor-level" && <path d={`M ${x - 15} ${center - 13} V ${center + 13} H ${x + 15} V ${center - 13} M ${x - 14} ${center + 5} H ${x + 14}`} />}
      {symbolId === "sensor-vibration" && <path d={`M ${x - 21} ${center} h 6 l 7 -10 8 20 8 -20 8 20 5 -10`} />}
    </g>;
  }
  if (symbolId === "sensor-encoder") return <g className={mark}><circle cx={x} cy={cy} r="14" />{[0, 90, 180, 270].map((angle) => <path key={angle} d={`M ${x} ${cy - 14} V ${cy - 8}`} transform={`rotate(${angle} ${x} ${cy})`} />)}<circle cx={x} cy={cy} r="3" /></g>;
  if (symbolId === "pneumatic-vovg-five-way") {
    const energized = properties.runtimeCoilEnergized === true;
    const line = (x1: number, y1: number, x2: number, y2: number) => ["M", x+x1, y+y1, "L", x+x2, y+y2].join(" ");
    return <g className={mark} data-vovg-position={energized ? "energized" : "released"}>
      {schematicLayout === "grid-vovg" && festoGridLeadPaths(x, y, true)}
      <rect x={x-34} y={y-20} width={72} height={40} />
      <rect x={x + (energized ? -34 : 2)} y={y - 20} width={36} height={40} style={{ fill: "#93c5fd", fillOpacity: 0.28, stroke: "none" }} data-vovg-active-cell="" />
      <path d={[
        line(2,-20,2,20), line(-52,-11,-34,-11), line(-52,11,-34,11),
        line(8,-36,8,-20), line(32,-36,32,-20), ...[6,20,34].map(port => line(port,20,port,38)),
        line(20,20,32,-20), line(8,-20,6,20), line(28,-15,32,-20), line(33,-14,32,-20),
        line(2,14,6,20), line(10,14,6,20), line(34,20,34,16), line(30,16,38,16),
        line(-16,20,-28,-20), line(-4,-20,-2,20), line(-29,-14,-28,-20), line(-23,-15,-28,-20),
        line(-6,14,-2,20), line(2,14,-2,20), line(-30,20,-30,16), line(-34,16,-26,16),
        ["M",x+38,y,"l",3,-5,3,10,3,-10,3,5].join(" "),
      ].join(" ")} />
    </g>;
  }
  if (symbolId === "pneumatic-vovg-no" || symbolId === "pneumatic-vovg-nc") {
    const energized = properties.runtimeCoilEnergized === true;
    const supplyOpen = symbolId === "pneumatic-vovg-no";
    const cell = (center: number, open: boolean) => {
      const port = center + (open ? -11 : 11);
      const arrow = open
        ? ["M",port,y+20,"L",center,y-20,"M",center-5,y-14,"L",center,y-20,"L",center+5,y-14]
        : ["M",center,y-20,"L",port,y+20,"M",port-5,y+14,"L",port,y+20,"L",port+5,y+14];
      return [...arrow,
        "M",center+(open?11:-11),y+20,"v",-4,"M",center+(open?7:-15),y+16,"h",8].join(" ");
    };
    return <g className={mark} data-vovg-position={energized ? "energized" : "released"}>
      {schematicLayout === "grid-vovg" && festoGridLeadPaths(x, y, false)}
      <rect x={x-34} y={y-20} width={72} height={40} />
      <rect x={x + (energized ? -34 : 2)} y={y - 20} width={36} height={40} style={{ fill: "#93c5fd", fillOpacity: 0.28, stroke: "none" }} data-vovg-active-cell="" />
      <path d={["M",x+2,y-20,"v",40,"M",x+20,y-36,"v",16,"M",x+9,y+20,"v",18,"M",x+31,y+20,"v",18,
        "M",x-52,y-11,"h",18,"M",x-52,y+11,"h",18,"M",x+38,y,"l",3,-5,3,10,3,-10,3,5].join(" ")} />
      <path d={cell(x+20, supplyOpen) + " " + cell(x-16, !supplyOpen)} />
    </g>;
  }
  if (symbolId === "sensor-encoder-differential") {
    const grid = schematicLayout === "grid-encoder";
    return <g className={mark} aria-label="Incremental encoder with differential A, B and Z outputs">
    <rect x={x - 25} y={y - (grid ? 67 : 40)} width={50} height={grid ? 114 : 80} rx={3} />
    <path d={["vcc", "zero", "shield"].map((id, index) => {
      const point = grid ? encoderGridTerminalPosition(true, id)! : { x: -47, y: (index - 1) * 22 };
      return `M ${x + point.x} ${y + point.y} H ${x - 25}`;
    }).join(" ")} />
    {(["A", "B", "Z"] as const).map((phase, index) => {
      const positive = grid ? encoderGridTerminalPosition(true, "phase-" + phase.toLowerCase())! : { x: 47, y: -35 + index * 28 };
      const gap = grid ? 20 : 14;
      const middleY = y + positive.y + gap / 2;
      return <g key={phase} data-encoder-pair={phase}>
        <path d={`M ${x + 25} ${y + positive.y} h ${positive.x - 25} M ${x + 25} ${y + positive.y + gap} h ${positive.x - 25}`} />
        <path d={`M ${x - 4} ${middleY + 4} h 5 v -8 h 7 v 8 h 5`} />
        {index < 2 && <path d={`M ${x - 25} ${middleY + gap} h 50`} strokeDasharray="2 4" />}
      </g>;
    })}
  </g>;
  }
  if (symbolId === "sensor-encoder-abc") return <g className={mark} aria-label="Incremental encoder with A, B and Z outputs">
    <rect x={x - 24} y={y - 31} width={48} height={62} rx={3} />
    <circle cx={x} cy={y} r={17} />
    <path d={["vcc", "zero", "shield", "phase-a", "phase-b", "phase-z"].map((id, index) => {
      const side = index < 3 ? -1 : 1;
      const point = schematicLayout === "grid-encoder" ? encoderGridTerminalPosition(false, id)! : { x: side * 47, y: (index % 3 - 1) * 22 };
      return `M ${x + point.x} ${y + point.y} H ${x + side * 24}`;
    }).join(" ")} />
    <path d={`M ${x - 10} ${y + 5} v -10 h 7 v 10 h 7 v -10 h 6`} />
  </g>;
  if (symbolId === "sensor-load-cell-bridge") return <g className={mark} aria-label="Six-wire load-cell bridge with separate housing shield">
    {schematicLayout === "grid-load-cell" && loadCellBridgeGridLeads.map(({ id, from, to }) => {
      const elbow = x + (from.x + to.x) / 2;
      return <path key={id} data-load-cell-grid-lead={id} d={`M ${x + from.x} ${y + from.y} H ${elbow} V ${y + to.y} H ${x + to.x}`} />;
    })}
    <path d={["M",x,y-20,"L",x+22,y,"L",x,y+20,"L",x-22,y,"Z",
      "M",x-47,y-26,"H",x,"V",y-20,"M",x-47,y+10,"H",x-34,"V",y-26,
      "M",x-47,y-8,"H",x-29,"V",y+28,"H",x,"V",y+20,"M",x-47,y+28,"H",x-29,
      "M",x+47,y-26,"H",x+30,"V",y,"H",x+22,"M",x+47,y-8,"H",x+36,"V",y+33,"H",x-22,"V",y,
      "M",x+47,y+10,"H",x+38].join(" ")} />
    <circle data-bridge-sense-junction="positive" cx={x - 34} cy={y - 26} r={2} style={{ fill: "currentColor" }} />
    <circle data-bridge-sense-junction="negative" cx={x - 29} cy={y + 28} r={2} style={{ fill: "currentColor" }} />
    <circle data-bridge-shield="" cx={x + 35} cy={y + 10} r={3} />
  </g>;
  if (symbolId === "sensor-load-cell") return <g className={mark}><path d={`M ${x - 25} ${cy - 10} H ${x + 25} M ${x - 16} ${cy + 10} H ${x + 16}`} /><path d={`M ${x - 12} ${cy - 10} L ${x - 6} ${cy + 10} M ${x + 12} ${cy - 10} L ${x + 6} ${cy + 10}`} /></g>;
  if (symbolId === "sensor-load-cell-four-wire") return <g className={mark} aria-label="Four-wire load cell bridge">
    <g transform={`translate(${x} ${y})`}>
      {schematicLayout === "grid-four-wire-bridge" ? Object.entries(gridFourWireBridgePins).map(([id, pin]) => {
        const lead = pin.y === 0 ? `H ${Math.sign(pin.x) * 24}` : `H -38 V ${Math.sign(pin.y) * 24} H 0`;
        return <path key={id} data-four-wire-bridge-lead={id} d={`M ${pin.x} ${pin.y} ${lead}`} />;
      }) : <path d="M -47 -24 H 0 M -47 24 H 0 M -47 0 H -24 M 24 0 H 47" />}
      {[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([sx, sy]) =>
        <g key={`${sx},${sy}`} transform={`scale(${sx} ${sy}) translate(12 12) rotate(-45)`}>
          <path d="M -17 0 H -9 M 9 0 H 17" />
          <rect x={-9} y={-3} width={18} height={6} fill="none" />
        </g>)}
    </g>
  </g>;
  if (symbolId === "sensor-ct") return <g className={mark} aria-label="Current transformer with simulated secondary current output"><circle cx={x} cy={cy} r="14" /><path d={`M ${x - 28} ${cy} H ${x + 28} M ${x + 14} ${cy + 7} H ${x + 27} V ${y} H ${x + 47}`} /><text x={x} y={cy + 5} textAnchor="middle" className={text}>CT</text></g>;
  if (symbolId === "sensor-ct-window") return <g className={mark} aria-label="Window current transformer with S1 and S2">
    <path d={`M ${x - 18} ${y - 25} V ${y + 25}`} />
    <circle cx={x - 18} cy={y} r="13" />
    {schematicLayout === "grid-window-ct" && <>
      <path data-ct-lead="signal" d={`M ${x + gridWindowCtTerminalOffset} ${y - gridWindowCtTerminalOffset} H ${x + 47} V ${y - 16}`} />
      <path data-ct-lead="return" d={`M ${x + gridWindowCtTerminalOffset} ${y + gridWindowCtTerminalOffset} H ${x + 47} V ${y + 16}`} />
    </>}
    <path d={`M ${x + 1} ${y - 11} V ${y + 11} M ${x + 47} ${y - 16} H ${x + 8} q 12 4 0 8 q 12 4 0 8 q 12 4 0 8 q 12 4 0 8 H ${x + 47}`} />
  </g>;
  if (schematicLayout === "grid-signal-converter") {
    const adc = symbolId === "signal-adc";
    const dac = symbolId === "signal-dac";
    const label = adc ? "A/D" : dac ? "D/A" : symbolId === "signal-resistance-transmitter" ? "Ω → mA" : "A → mA";
    const halfWidth = adc || dac ? 24 : 33;
    const { in: input, out, common } = gridThreeTerminalControlPins;
    return <g className={mark}>
      <rect x={x - halfWidth} y={y - 16} width={halfWidth * 2} height={32} rx="3" />
      <path data-signal-converter-leads="" d={`M ${x + input.x} ${y} H ${x - halfWidth} M ${x + halfWidth} ${y} H ${x + out.x} M ${x} ${y + 16} V ${y + common.y}`} />
      <text x={x} y={y + 5} textAnchor="middle" className={text}>{label}</text>
    </g>;
  }
  if (symbolId === "signal-adc" || symbolId === "signal-dac") return <g className={mark} aria-label={symbolId === "signal-adc" ? "Analog to digital converter" : "Digital to analog converter"}>
    <rect x={x - 24} y={cy - 15} width="48" height="30" rx="3" />
    {["in", "out", "common"].map((terminalId) => {
      const offset = controlTerminalOffset(symbolId, terminalId)!;
      return <path key={terminalId} d={`M ${x + offset.x} ${y + offset.y} H ${x + Math.sign(offset.x) * 24}`} />;
    })}
    <text x={x} y={cy + 5} textAnchor="middle" className={text}>{symbolId === "signal-adc" ? "A/D" : "D/A"}</text>
  </g>;
  if (symbolId === "signal-current-transmitter" || symbolId === "signal-resistance-transmitter") {
    const measuresResistance = symbolId === "signal-resistance-transmitter";
    return <g className={mark} aria-label={measuresResistance ? "Resistance to current transmitter" : "Current to 4–20 mA transmitter"}>
      <rect x={x - 33} y={cy - 15} width="66" height="30" rx="3" />
      {["in", "out", "common"].map(id => {
        const offset = controlTerminalOffset(symbolId, id)!;
        return <path key={id} data-transmitter-lead={id} d={`M ${x + offset.x} ${y + offset.y} H ${x + Math.sign(offset.x) * 33}`} />;
      })}
      <text x={x} y={cy + 5} textAnchor="middle" className={text}>{measuresResistance ? "Ω" : "A"} → mA</text>
    </g>;
  }

  if (symbolId === "pneumatic-frl" || /^pneumatic-(?:valve-|cylinder-)/.test(symbolId)) {
    const onGrid = schematicLayout === "grid-pneumatic-control";
    const center = onGrid ? y : cy;
    const symbol = symbolId === "pneumatic-frl"
      ? <g className={mark}>{[-18, 0, 18].map((offset) => <rect key={offset} x={x + offset - 7} y={center - 12} width="14" height="24" rx="2" />)}<path d={`M ${x - 18} ${center - 8} L ${x - 18} ${center + 8} M ${x} ${center - 8} L ${x} ${center + 8}`} /></g>
      : symbolId.startsWith("pneumatic-valve-")
      ? <g className={mark}>{symbolId.endsWith("5-2") ? <><rect x={x - 26} y={center - 15} width="26" height="30" /><rect x={x} y={center - 15} width="26" height="30" /><path d={`M ${x - 22} ${center + 8} L ${x - 4} ${center - 8} M ${x + 4} ${center - 8} L ${x + 22} ${center + 8}`} /></> : <><rect x={x - 18} y={center - 15} width="36" height="30" /><path d={`M ${x - 13} ${center + 8} L ${x + 13} ${center - 8} M ${x} ${center - 15} V ${center + 15}`} /></>}<circle cx={x - 32} cy={center} r="4" /><circle cx={x + 32} cy={center} r="4" /></g>
      : <g className={mark}><rect x={x - 24} y={center - 12} width="34" height="24" /><path d={`M ${x + 10} ${center} H ${x + 28}`} />{symbolId.endsWith("single") ? <path d={`M ${x - 18} ${center - 8} L ${x - 10} ${center + 8} L ${x - 2} ${center - 8} L ${x + 6} ${center + 8}`} /> : <path d={`M ${x - 24} ${center} H ${x + 10}`} />}</g>;
    if (!onGrid) return symbol;
    return <g aria-label={componentName}>
      <rect className={mark} x={x - 39} y={y - 26} width={78} height={52} rx={3} />
      {symbol}
      {Object.entries(gridPneumaticControlPins(symbolId)).map(([id, pin]) =>
        <path key={id} className={mark} data-pneumatic-control-lead={id}
          d={`M ${x + pin.x} ${y + pin.y} ${pin.x === 0 ? `V ${y + 26}` : `H ${x + Math.sign(pin.x) * 39}`}`} />
      )}
    </g>;
  }
  const hydraulicOnGrid = schematicLayout === "grid-hydraulic";
  const hydraulicReach = hydraulicOnGrid ? gridHydraulicPortReach : 47;
  if (symbolId === "hydraulic-pump-ported") return <g className={mark} transform={`translate(${x} ${y})`}>
    <circle r={16} fill="none" />
    <path data-hydraulic-port-leads="" d={`M ${-hydraulicReach} 0 H -16 M ${hydraulicReach} 0 H 16`} />
    <path d="M 14 0 L 4 -6 V 6 Z" fill="currentColor" />
  </g>;
  if (symbolId === "hydraulic-cylinder-ported") return <g className={mark} transform={`translate(${x} ${y})`}>
    <rect x={-31} y={-15} width={57} height={28} fill="none" />
    {hydraulicOnGrid ? <>
      <path data-hydraulic-port-leads="" d={`M ${-hydraulicReach} ${gridHydraulicCylinderPortY} V -27 H -22 V -15 M ${hydraulicReach} ${gridHydraulicCylinderPortY} V -27 H 14 V -15`} />
      <path d="M -5 -15 V 13 M -5 -1 H 43" />
    </> : <path d="M -22 -34 V -15 M 14 -34 V -15 M -5 -15 V 13 M -5 -1 H 43" />}
  </g>;
  if (symbolId === "hydraulic-relief-ported") return <g className={mark} transform={`translate(${x} ${y})`}>
    <rect x={-15} y={-12} width={30} height={24} fill="none" />
    <path data-hydraulic-port-leads="" d={`M ${-hydraulicReach} 0 H -15 M ${hydraulicReach} 0 H 15`} />
    <path d="M -10 0 H 10 L 5 -4 M 10 0 L 5 4 M 0 12 V 14 L -4 16 L 4 18 L -4 20 L 0 22 V 24" />
    <path d="M -24 0 V -22 H 0 V -12" strokeDasharray="3 2" />
  </g>;
  if (symbolId === "hydraulic-pump") return <g className={mark}><circle cx={x} cy={cy} r="15" /><path d={`M ${x - 8} ${cy + 9} L ${x + 9} ${cy} L ${x - 8} ${cy - 9} Z`} /></g>;
  if (symbolId === "hydraulic-cylinder") return <g className={mark}><rect x={x - 24} y={cy - 12} width="34" height="24" /><path d={`M ${x + 10} ${cy} H ${x + 28} M ${x - 24} ${cy} H ${x + 2}`} /></g>;
  if (symbolId === "hydraulic-relief") return <g className={mark}><path d={`M ${x - 25} ${cy} H ${x - 9} M ${x + 9} ${cy} H ${x + 25} M ${x - 9} ${cy - 10} L ${x + 9} ${cy + 10}`} /><path d={`M ${x - 14} ${cy - 15} L ${x - 7} ${cy - 9} L ${x - 14} ${cy - 3} L ${x - 7} ${cy + 3}`} /></g>;
  if (schematicLayout === "grid-compressor") {
    return <g className={mark} aria-label="Air compressor electrical connections">
      <rect x={x - 48} y={y - 24} width={96} height={48} rx={3} />
      <circle cx={x} cy={y} r={15} />
      <path d={`M ${x - 8} ${y + 9} L ${x + 9} ${y} L ${x - 8} ${y - 9} Z`} />
      {Object.entries(gridThreePhaseLoadPins).map(([id, pin]) =>
        <path key={id} data-compressor-lead={id} d={`M ${x + pin.x} ${y + pin.y} ${id === "pe" ? `H ${x + 48}` : `V ${y - 24}`}`} />
      )}
    </g>;
  }
  if (symbolId === "pneumatic-compressor") return <g className={mark}><circle cx={x} cy={cy} r="15" /><path d={`M ${x - 8} ${cy + 9} L ${x + 9} ${cy} L ${x - 8} ${cy - 9} Z`} /><path d={`M ${x + 15} ${cy} H ${x + 27}`} /></g>;


  if (["hvac-heater", "hvac-fan", "hvac-chiller", "panel-heater", "panel-fan"].includes(symbolId)) {
    const heater = symbolId.endsWith("-heater");
    const fan = symbolId.endsWith("-fan");
    const modelId = fan ? symbolId.replace("-fan", "-cooling-fan") : symbolId;
    const onGrid = schematicLayout === "grid-climate-power";
    return <g className={mark} aria-label={componentName ?? (heater ? "Three-phase heater" : fan ? "Three-phase cooling fan" : "Three-phase chiller")}>
      <rect x={x - (onGrid ? 48 : 27)} y={onGrid ? y - 34 : cy - 20} width={onGrid ? 96 : 54} height="40" rx="2" />
      {(["l1", "l2", "l3", "pe"] as const).map((id) => {
        const offset = onGrid ? gridThreePhaseLoadPins[id] : controlTerminalOffset(modelId, id)!;
        return <path key={id} data-climate-power-lead={id}
          d={`M ${x + offset.x} ${y + offset.y} ${onGrid ? (id === "pe" ? `H ${x + 48}` : `V ${y - 34}`) : `H ${x + Math.sign(offset.x) * 27}`}`} />;
      })}
      {heater ? <path d={`M ${x - 19} ${cy} H ${x - 14} L ${x - 7} ${cy - 10} L ${x} ${cy + 10} L ${x + 7} ${cy - 10} L ${x + 14} ${cy} H ${x + 19}`} />
        : <><circle cx={x} cy={cy} r="15" />{(fan ? [0, 120, 240] : [0, 60, 120]).map((angle) => <path key={angle}
          d={fan ? `M ${x} ${cy} C ${x + 14} ${cy - 3} ${x + 15} ${cy - 12} ${x + 4} ${cy - 13}` : `M ${x - 13} ${cy} H ${x + 13}`}
          transform={`rotate(${angle} ${x} ${cy})`} />)}</>}
    </g>;
  }
  const hvacOnGrid = schematicLayout === "grid-hvac-control";
  const hvacTerminals = ["hvac-thermostat", "hvac-humidistat", "hvac-damper"].includes(symbolId) && <>
    <rect x={x - 24} y={cy - 19} width="48" height="51" rx="2" />
    {(["in", "out", "common"] as const).map((terminalId) => {
      const offset = hvacOnGrid ? gridThreeTerminalControlPins[terminalId] : controlTerminalOffset(symbolId, terminalId)!;
      const lead = hvacOnGrid && terminalId === "common" ? `V ${cy + 32}` : `H ${x + Math.sign(offset.x) * 24}`;
      return <path key={terminalId} data-hvac-lead={terminalId}
        d={`M ${x + offset.x} ${y + offset.y} ${lead}`} />;
    })}
  </>;
  if (symbolId === "hvac-thermostat" || symbolId === "hvac-humidistat") {
    const thermostat = symbolId === "hvac-thermostat";
    const signal = evaluateFunctionalSignal(symbolId, properties, "out");
    const closed = signal?.value === true;
    const state = signal?.error ? "fault" : closed ? "contact closed" : "contact open";
    const label = `${thermostat ? "Thermostat" : "Humidistat"}: ${state}`;
    const contactY = cy + 22;
    return <g className={mark} aria-label={label}>
      <title>{label}</title>
      {hvacTerminals}
      <circle cx={x} cy={cy} r="14" />
      <text x={x} y={cy + 5} textAnchor="middle" className={text}>{thermostat ? "T" : "H"}</text>
      <path d={closed ? `M ${x - 12} ${contactY} L ${x + 12} ${contactY}` : `M ${x - 12} ${contactY} L ${x + 5} ${contactY - 6} M ${x + 9} ${contactY} H ${x + 12}`} />
    </g>;
  }
  if (symbolId === "hvac-damper") {
    const position = properties.runtimeDamperPositionPercent ?? properties.positionPercent;
    const validPosition = typeof position === "number" && Number.isFinite(position) && position >= 0 && position <= 100;
    const rise = validPosition ? 8 * (1 - position / 100) : 4;
    const label = validPosition ? `Damper position ${position.toFixed(1)}%` : "Damper position unavailable";
    return <g className={mark} aria-label={label}><title>{label}</title>{hvacTerminals}{[-9, 0, 9].map((offset) => <path key={offset} d={`M ${x - 20} ${cy + offset + rise} L ${x + 20} ${cy + offset - rise}`} />)}</g>;
  }

  if (symbolId === "solar-panel-dc" || symbolId === "solar-battery-dc") {
    const panel = symbolId === "solar-panel-dc";
    const onGrid = schematicLayout === "grid-renewable-dc";
    const center = onGrid ? y : cy;
    return <g className={mark} aria-label={panel ? "DC photovoltaic panel" : "DC battery bank"}>
      {renewableDcTerminals.map(({ id, position }) => {
        const offset = onGrid ? gridRenewableDcPins[id as keyof typeof gridRenewableDcPins] : position!;
        const end = id === "pe" ? `V ${center + 15}` : `H ${x + Math.sign(offset.x) * (panel ? 20 : 5)}`;
        return <path key={id} data-renewable-dc-lead={id} d={`M ${x + offset.x} ${y + offset.y} ${end}`} />;
      })}
      {panel ? <>
        <rect x={x - 20} y={center - 15} width="40" height="30" rx="2" />
        {[-7, 7].map((offset) => <path key={offset} d={`M ${x + offset} ${center - 15} V ${center + 15} M ${x - 20} ${center + offset} H ${x + 20}`} />)}
      </> : <>
        <path d={`M ${x - 5} ${center - 12} V ${center + 12} M ${x + 5} ${center - 7} V ${center + 7}`} />
        <path d={`M ${x - 20} ${center + 15} H ${x + 20}`} strokeDasharray="3 2" />
      </>}
    </g>;
  }
  if (symbolId === "solar-panel") return <g className={mark}><rect x={x - 20} y={cy - 15} width="40" height="30" rx="2" />{[-7, 7].map((offset) => <path key={offset} d={`M ${x + offset} ${cy - 15} V ${cy + 15} M ${x - 20} ${cy + offset} H ${x + 20}`} />)}</g>;
  if (symbolId === "solar-controller") {
    const onGrid = schematicLayout === "grid-charge-controller";
    const center = onGrid ? y : cy;
    return <g className={mark} aria-label="Solar charge controller">
      <rect x={x - 21} y={center - 14} width="42" height="28" rx="3" />
      {(["in", "out", "common"] as const).map((terminalId) => {
        const offset = onGrid ? gridThreeTerminalControlPins[terminalId] : controlTerminalOffset("renewable-charge-controller", terminalId)!;
        const lead = onGrid && terminalId === "common" ? `V ${y + 14}` : `H ${x + Math.sign(offset.x) * 21}`;
        return <path key={terminalId} data-charge-controller-lead={terminalId}
          d={`M ${x + offset.x} ${y + offset.y} ${lead}`} />;
      })}
      <text x={x} y={center + 5} textAnchor="middle" className={text}>CC</text>
    </g>;
  }
  if (symbolId === "solar-battery") return <g className={mark}><path d={`M ${x - 24} ${cy} H ${x - 5} M ${x + 5} ${cy} H ${x + 24} M ${x - 5} ${cy - 12} V ${cy + 12} M ${x + 5} ${cy - 7} V ${cy + 7}`} /></g>;
  if (symbolId === "solar-inverter-single-phase") {
    const onGrid = schematicLayout === "grid-renewable-ac";
    const center = onGrid ? y : cy;
    const halfHeight = onGrid ? 26 : 20;
    return <g className={mark} aria-label="Single-phase DC to AC inverter">
      <rect x={x - 24} y={center - halfHeight} width="48" height={2 * halfHeight} rx="2" />
      {inverterTerminals.map(({ id, position }) => {
        const offset = onGrid ? gridRenewableAcPins[id] : position!;
        const end = id === "pe" ? `V ${center + halfHeight}` : `H ${x + Math.sign(offset.x) * 24}`;
        return <path key={id} data-inverter-lead={id} d={`M ${x + offset.x} ${y + offset.y} ${end}`} />;
      })}
      <path d={`M ${x} ${center - 20} V ${center + halfHeight}`} />
      <text x={x - 12} y={center + 4} textAnchor="middle" className={text}>DC</text>
      <text x={x + 12} y={center + 4} textAnchor="middle" className={text}>~</text>
    </g>;
  }
  if (symbolId === "solar-inverter") return <g className={mark}><rect x={x - 23} y={cy - 14} width="46" height="28" rx="3" /><text x={x} y={cy + 5} textAnchor="middle" className={text}>DC~</text></g>;
  if (symbolId === "solar-grid-tie-two-pole") {
    const onGrid = schematicLayout === "grid-renewable-ac";
    const center = onGrid ? y : cy;
    const closed = gridTieClosed(properties.gridPresent === true, Number(properties.frequencyDifferenceHz ?? 0));
    return <g className={mark} aria-label={`Two-pole grid tie switch, ${closed ? "closed" : "open"}`}>
      {gridTieTerminals.map(({ id, position }) => {
        const offset = onGrid ? gridRenewableAcPins[id] : position!;
        return <path key={id} data-grid-tie-lead={id}
          d={`M ${x + offset.x} ${y + offset.y} H ${x + Math.sign(offset.x) * 12}`} />;
      })}
      {(onGrid ? [-20, 20] : [-12, 12]).map((offset) => <path key={offset} data-grid-tie-contact={closed ? "closed" : "open"}
        d={`M ${x - 12} ${center + offset} L ${x + 12} ${center + offset - (closed ? 0 : 8)}`} />)}
      <path d={`M ${x - 6} ${center - 10} V ${center + 6}`} strokeDasharray="2 2" />
    </g>;
  }
  if (symbolId === "solar-grid-tie") return <g className={mark}><path d={`M ${x - 25} ${cy} H ${x - 7} M ${x + 7} ${cy} H ${x + 25} M ${x - 7} ${cy + 10} L ${x + 7} ${cy - 10}`} /><path d={`M ${x + 20} ${cy - 14} V ${cy + 14}`} /></g>;

  if (symbolId === "safety-dual-relay") return <g className={mark} aria-label="Generic dual-channel monitoring relay">
    <rect x={x - 32} y={y - 36} width="64" height={schematicLayout === "grid-dual-monitoring" ? 64 : 52} rx="4" />
    {(["in-a", "in-b", "reset", "out", "common"] as const).map((id) => {
      const onGrid = schematicLayout === "grid-dual-monitoring";
      const offset = onGrid ? gridDualMonitoringPins[id] : controlTerminalOffset("safety-dual-relay", id)!;
      const edge = id === "common" ? `V ${y + (onGrid ? 28 : 16)}` : `H ${x + Math.sign(offset.x) * 32}`;
      return <path key={id} data-dual-relay-lead={id} d={`M ${x + offset.x} ${y + offset.y} ${edge}`} />;
    })}
    <text x={x} y={y - 5} textAnchor="middle" className={text}>2 CH</text>
  </g>;
  if (symbolId === "safety-relay" || /^safety-relay-\d+$/.test(symbolId)) {
    const onGrid = schematicLayout === "grid-pilz-relay";
    const halfHeight = onGrid ? 86 : 47;
    const pin = (id: string) => (onGrid ? gridPilzRelayPin(id) : controlTerminalOffset("catalog-safety-relay", id))!;
    return <g className={mark} aria-label="Pilz PNOZ X2.7P safety relay, 24 volts AC/DC, three safety normally-open contacts and one auxiliary normally-closed contact">
      <rect x={x - 54} y={y - halfHeight} width="108" height={2 * halfHeight} rx="4" />
      {["a1", "a2", "s11", "s52", "s21", "s22", "s12", "s34", "13", "14", "23", "24", "33", "34", "41", "42"].map(terminalId => {
        const offset = pin(terminalId);
        const lead = terminalId === "a1" || terminalId === "a2" ? `V ${y - halfHeight}` : `H ${x + Math.sign(offset.x) * 54}`;
        return <path key={terminalId} data-safety-relay-lead={terminalId} d={`M ${x + offset.x} ${y + offset.y} ${lead}`} />;
      })}
      <text x={x} y={y - 5} textAnchor="middle" className={text}>PILZ</text>
      <text x={x} y={y + 15} textAnchor="middle" className={text}>PNOZ X2.7P</text>
      {([["13", "14"], ["23", "24"], ["33", "34"], ["41", "42"]] as const).map(([common, output]) => {
        const start = pin(common);
        const end = pin(output);
        const closed = evaluateFunctionalSignal("catalog-safety-relay", properties, output)?.value === true;
        const bladeX = x + 33;
        return <g key={common} data-safety-contact={`${common}-${output}`} data-state={closed ? "closed" : "open"}>
          <path d={`M ${x + 54} ${y + start.y} H ${bladeX} M ${x + 54} ${y + end.y} H ${bladeX}`} />
          <path d={`M ${bladeX} ${y + start.y} L ${closed ? bladeX : bladeX - 6} ${y + end.y}`} />
        </g>;
      })}
    </g>;
  }
  const monitoringOnGrid = schematicLayout === "grid-monitoring";
  const monitoringLeads = ["safety-light-curtain", "safety-pull-cord", "safety-zero-speed", "safety-earth-leakage"].includes(symbolId) && <>
    <rect x={x - 31} y={cy - 20} width="62" height="44" rx="2" />
    {(["in", "out", "common"] as const).map((id) => {
      const offset = monitoringOnGrid ? gridThreeTerminalControlPins[id] : controlTerminalOffset(symbolId, id)!;
      const lead = monitoringOnGrid && id === "common" ? `V ${cy + 24}` : `H ${x + Math.sign(offset.x) * 31}`;
      return <path key={id} data-monitoring-lead={id}
        d={`M ${x + offset.x} ${y + offset.y} ${lead}`} />;
    })}
  </>;
  if (symbolId === "safety-light-curtain") return <g className={mark}>{monitoringLeads}<path d={`M ${x - 18} ${cy - 16} V ${cy + 16} M ${x + 18} ${cy - 16} V ${cy + 16}`} />{[-8, 0, 8].map((offset) => <path key={offset} d={`M ${x - 13} ${cy + offset} H ${x + 13}`} />)}</g>;
  if (symbolId === "safety-pull-cord") return <g className={mark}>{monitoringLeads}<path d={`M ${x - 28} ${cy - 8} H ${x + 18} M ${x + 8} ${cy - 8} V ${cy + 12} M ${x} ${cy + 12} H ${x + 16}`} /></g>;
  if (symbolId === "safety-zero-speed") return <g className={mark}>{monitoringLeads}<circle cx={x} cy={cy} r="15" /><text x={x} y={cy + 5} textAnchor="middle" className={text}>0</text></g>;
  if (symbolId === "safety-phase-failure") {
    const onGrid = schematicLayout === "grid-phase-monitor";
    const halfWidth = onGrid ? 48 : 33;
    const earth = onGrid ? gridThreePhaseLoadPins.pe : powerTerminalOffset(symbolId, "pe")!;
    return <g className={mark} aria-label="Phase failure relay">
    {(["l1", "l2", "l3"] as const).map((phase) => {
      const offset = onGrid ? gridThreePhaseLoadPins[phase] : powerTerminalOffset(symbolId, phase)!;
      const pinX = x + offset.x;
      const present = properties[phase] === true;
      return <g key={phase} data-phase-monitor-input={phase} aria-label={phase.toUpperCase() + (present ? " present" : " absent")}>
        <path data-phase-monitor-lead={phase} d={`M ${pinX} ${y + offset.y} V ${cy - 5}`} />
        <circle cx={pinX} cy={cy} r="5" style={{ fill: present ? "#15803d" : "none" }} />
      </g>;
    })}
    <rect x={x - halfWidth} y={cy - 8} width={halfWidth * 2} height="28" rx="2" />
    <path data-phase-monitor-lead="pe" d={`M ${x + earth.x} ${y + earth.y} H ${x + halfWidth}`} />
    </g>;
  }
  if (symbolId === "safety-earth-leakage") return <g className={mark}>{monitoringLeads}<circle cx={x} cy={cy - 3} r="11" /><path d={`M ${x} ${cy + 8} V ${cy + 16} M ${x - 9} ${cy + 16} H ${x + 9} M ${x - 5} ${cy + 20} H ${x + 5}`} /></g>;

  if (symbolId === "panel-busbar-3p-n") return <g className={mark} aria-label="Three phase rails and separate neutral rail">
    {busbarTerminals.map(({ id, position }) => {
      const pin = schematicLayout === "grid-busbar" ? gridBusbarPin(id)! : position!;
      return <path key={id} data-busbar-lead={id} d={`M ${x + pin.x} ${y + pin.y} H ${x}`} />;
    })}
  </g>;
  if (symbolId === "panel-busbar") return <g className={mark}>{[-8, 0, 8].map((offset) => <path key={offset} d={`M ${x - 27} ${cy + offset} H ${x + 27}`} />)}<path d={`M ${x - 20} ${cy + 16} H ${x + 20}`} /></g>;
  if (symbolId === "panel-distribution") {
    const onGrid = schematicLayout === "grid-distribution-board";
    const center = onGrid ? y : cy;
    const halfWidth = onGrid ? 48 : 24;
    return <g className={mark} aria-label="Distribution board">
      <rect x={x - halfWidth} y={center - 15} width={halfWidth * 2} height="30" rx="3" />
      {(["l1", "l2", "l3", "pe"] as const).map((id) => {
        const offset = onGrid ? gridThreePhaseLoadPins[id] : controlTerminalOffset("panel-distribution-board", id)!;
        const lead = onGrid && id !== "pe" ? `V ${center - 15}` : `H ${x + Math.sign(offset.x) * halfWidth}`;
        return <path key={id} data-distribution-board-lead={id}
          d={`M ${x + offset.x} ${y + offset.y} ${lead}`} />;
      })}
      {[-9, 0, 9].map((offset) => <path key={offset} d={`M ${x - 17} ${center + offset} H ${x + 17}`} />)}
    </g>;
  }
  if (symbolId === "panel-enclosure") return <g className={mark} aria-label="Panel enclosure">
    <rect x={x - 30} y={cy - 22} width={60} height={44} />
    <rect x={x - 25} y={cy - 17} width={50} height={34} />
    <path d={`M ${x + 18} ${cy - 4} v 8`} />
  </g>;
  if (symbolId === "panel-mounting-plate") return <g className={mark} aria-label="Mounting plate blank">
    <rect x={x - 27} y={cy - 20} width={54} height={40} />
    <path d={`M ${x - 19} ${cy} h 38 M ${x} ${cy - 12} v 24`} strokeDasharray="3 4" />
  </g>;
  if (symbolId === "panel-din-rail") return <g className={mark}><rect x={x - 34} y={cy - 8} width={68} height={16} />{properties.perforated !== false && [-20, 0, 20].map((offset) => <rect key={offset} x={x + offset - 5} y={cy - 2} width={10} height={4} rx={2} />)}</g>;
  if (schematicLayout === "grid-panel-control") {
    const interlock = symbolId === "panel-door-interlock";
    const halfWidth = interlock ? 22 : 12;
    const { in: input, out, common } = gridThreeTerminalControlPins;
    return <g className={mark} aria-label={interlock ? "Door interlock switch" : "Indicator tower stack light"}>
      <rect x={x - halfWidth} y={y - 24} width={halfWidth * 2} height={48} rx={3} />
      <path data-panel-control-leads="" d={`M ${x + input.x} ${y + input.y} H ${x - halfWidth} M ${x + out.x} ${y + out.y} H ${x + halfWidth} M ${x + common.x} ${y + common.y} V ${y + 24}`} />
      {interlock ? <>
        <path d={`M ${x - 11} ${y} H ${x + 11}`} />
        <circle cx={x} cy={y + 9} r={2} />
      </> : <>
        <path d={`M ${x - 12} ${y - 8} H ${x + 12} M ${x - 12} ${y + 8} H ${x + 12}`} />
        {[["red", "#d5242a"], ["yellow", "#d39700"], ["green", "#18865d"]].map(([channel, color], index) =>
          <circle key={channel} cx={x} cy={y - 16 + 16 * index} r={4} fill={color} fillOpacity={properties[channel] === true ? 1 : .22} />
        )}
      </>}
    </g>;
  }
  if (symbolId === "panel-door-interlock") return <g className={mark}><rect x={x - 18} y={cy - 16} width="24" height="32" /><path d={`M ${x + 6} ${cy} H ${x + 26} M ${x - 8} ${cy} H ${x + 4}`} /><circle cx={x - 3} cy={cy + 7} r="2" /></g>;
  if (symbolId === "panel-stack-light") return <g className={mark} aria-label="Indicator tower stack light">
    <rect x={x - 12} y={y - 27} width="24" height="42" rx="3" />
    <path d={`M ${x - 47} ${y - 18} H ${x - 12} M ${x + 12} ${y - 18} H ${x + 47}
      M ${x - 47} ${y - 6} H ${x - 12} M ${x - 12} ${y - 13} H ${x + 12} M ${x - 12} ${y + 1} H ${x + 12}`} />
    {[["red", "#d5242a"], ["yellow", "#d39700"], ["green", "#18865d"]].map(([channel, color], index) => <circle key={channel} cx={x} cy={y - 20 + index * 14} r="4" fill={color} fillOpacity={properties[channel] === true ? 1 : .22} />)}
  </g>;

  if (symbolId === "cable-multicore" || symbolId === "cable-armored" || symbolId === "cable-shielded") {
    const power = schematicLayout === "grid-cable-power";
    const shielded = schematicLayout === "grid-cable-shielded";
    const center = power || shielded ? y : cy;
    const symbol = symbolId === "cable-multicore" ? <g className={mark}><path d={`M ${x - 28} ${center - 8} H ${x + 28} M ${x - 28} ${center} H ${x + 28} M ${x - 28} ${center + 8} H ${x + 28}`} /></g>
      : symbolId === "cable-armored" ? <g className={mark}><path d={`M ${x - 28} ${center - 11} H ${x + 28} M ${x - 28} ${center + 11} H ${x + 28} M ${x - 24} ${center - 5} L ${x - 16} ${center + 5} L ${x - 8} ${center - 5} L ${x} ${center + 5} L ${x + 8} ${center - 5} L ${x + 16} ${center + 5} L ${x + 24} ${center - 5}`} /></g>
      : <g className={mark}><path d={`M ${x - 28} ${center - 12} H ${x + 28} M ${x - 28} ${center + 12} H ${x + 28} M ${x - 28} ${center} H ${x + 18}`} /><path d={`M ${x + 18} ${center - 6} L ${x + 27} ${center} L ${x + 18} ${center + 6}`} /></g>;
    if (!power && !shielded) return symbol;
    const halfWidth = power ? 48 : 36;
    const pins = power ? gridThreePhaseLoadPins : gridPoweredSensorPins;
    return <g aria-label={componentName}>
      <rect className={mark} x={x - halfWidth} y={y - 26} width={halfWidth * 2} height={52} rx={3} />
      {symbol}
      {Object.entries(pins).map(([id, pin]) => {
        const lead = power && id !== "pe" ? `V ${y - 26}` : `H ${x + Math.sign(pin.x) * halfWidth}`;
        return <path key={id} className={mark} data-cable-model-lead={id} d={`M ${x + pin.x} ${y + pin.y} ${lead}`} />;
      })}
    </g>;
  }
  if (symbolId === "cable-tray") return <g className={mark} aria-label="Cable tray route"><path d={`M ${x - 47} ${y - 18} H ${x + 47} M ${x - 36} ${y - 32} H ${x + 36} M ${x - 36} ${y - 4} H ${x + 36}`} />{[-24, -8, 8, 24].map((offset) => <path key={offset} d={`M ${x + offset} ${y - 32} V ${y - 4}`} />)}<path d={`M ${x - 47} ${y - 6} H ${x - 36}`} /></g>;
  return <g className={mark} data-symbol-fallback="true"><path d={`M ${x - 28} ${cy - 10} H ${x + 28} M ${x - 20} ${cy} H ${x + 20} M ${x - 28} ${cy + 10} H ${x + 28}`} /></g>;
}

