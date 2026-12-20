import {ForegroundWorkspace} from "../services/foregroundWorkspace";
import {newProjectInstance} from "../projects/projectIdentity";
import {verifiedAccount,revokeCapturedSession,type VerifiedSessionAuthority} from "../services/productAccount";
import {ownedProjectStore} from "../projects/ownedProjectStore";
import {OwnedProjects} from "../components/OwnedProjects";
import {accountWords} from "../services/accountCopy";
import {AccountRestoration,accountRestorationKey} from "../services/accountRestoration";
import {ManualProjectSave,type SaveDestination} from "../components/ManualProjectSave";
import { WorkspaceOwnership, type GuestTransferConsent } from "../services/workspaceOwnership";
import { useInterfaceTheme } from "./useInterfaceTheme";
import { automaticWireBends, newWireRoute, wireRouteObstacles } from "../cad/automaticWireRoute";
import { copyComponentSelection, pasteComponentSelection, type ComponentClipboard } from "../cad/documentOps";
import { displayTerminalLabel } from "../electrical/terminalLabels";
import { ModelRunSummary } from "../components/ModelRunSummary";
import { IndicatorColorPalette } from "../components/IndicatorColorPalette";
import { DraftingLayerFields } from "../components/DraftingLayerFields";
import type { DraftingLayer } from "../types/electrical";
import { createEntityLayer, lockedDraftingEditReason, moveDraftingLayer, resolveDraftingStyle, updateDraftingLayer, updateEntityDrafting, type DraftingSelection } from "../cad/draftingLayers";
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import type { User } from "@supabase/supabase-js";
import { deviceEnvelope, roundDeviceFace, valvePlanEnvelope } from "../catalog/deviceEnvelopes";
import { indexComponentCatalog } from "../catalog/catalogSearch";
import { catalogById, componentLibraryById, componentLibraryCatalog, dolCatalog } from "../catalog/dolCatalog";
import { canPlaceComponent, createManualWire, duplicateComponentInstance, findOpenPlacement, moveComponentsByOffset, nextComponentReference, placementLayout, positionCustomTerminal, reconnectWire, removeComponent, removeWire, renameWire, transformComponent, type ComponentTransform, updateComponentProperty } from "../cad/documentOps";
import { defaultSchematicLayout, controlTerminalOffset, instanceFootprint, maxSchematicSymbolSize, panelHardwareDimensions } from "../cad/componentGeometry";
import { schematicGraphicsToSymbolGraphics } from "../cad/userSymbol";
import { componentPropertyInputType } from "../cad/componentPropertyInput";
import { cameraBounds, fitDrawingCamera, MAX_FREE_ZOOM, MIN_FREE_ZOOM, unobstructedDrawingBounds, zoomDrawingAt, type DrawingCamera } from "../cad/drawingCamera";
import { svgDrawingBounds } from "../cad/svgDrawingBounds";
import { DrawingGuideEditor } from "../components/DrawingGuideEditor";
import { DrawingGridEditor } from "../components/DrawingGridEditor";
import { defaultDrawingGrid, snapDrawingCoordinate, validDrawingGrid, type DrawingGrid } from "../cad/drawingGrid";
import { PrintLayoutEditor } from "../components/PrintLayoutEditor";
import { printFrameBounds, validPrintLayout, type PrintLayout } from "../cad/printLayout";
import { MAX_DRAWING_GUIDES } from "../cad/drawingGuides";
import type { DrawingGuide } from "../types/electrical";
import { applyGenericTopologyTerminals, genericTopologyChoices, genericTopologyTerminalsForChange } from "../cad/componentTopology";
import { toggleComponentSelection } from "../cad/componentSelection";
import { appendWireRoutePoint, type WireBranchSource } from "../cad/wirePath";
import { deleteGraphicPathVertex, graphicPathLength, insertGraphicPathVertex, moveGraphicPathVertex } from "../cad/graphicPath";
import { componentsInStackOrder, reorderComponents } from "../cad/componentStack";
import { circularMountingMarks, duplicateSchematicGraphic, canReorderSchematicGraphics, reorderSchematicGraphic, setSchematicGraphicBounds, setSchematicGraphicProfile, type GraphicStackCapabilities, type GraphicStackOrder } from "../cad/graphicOps";
import { recordProjectEdit, redoProject, undoProject, type ProjectHistory } from "../cad/projectHistory";
import { canConnectTerminals, connectionSignalIssue, validateCircuit } from "../electrical/topology";
import type { EngineeringDrawingId } from "../projects/engineeringDrawings";
import { addFreeSchematicSheet, createBlankProject, createMotorStarterWorkbook, loadTemplateIntoSheet, replaceSheetDocument } from "../projects/starterProject";
import { createFourSheetDolWorkbook } from "../projects/fourSheetDolWorkbook";
import { createFourSheetStarDeltaWorkbook } from "../projects/fourSheetStarDeltaWorkbook";
import { createFourSheetReversingWorkbook } from "../projects/fourSheetReversingWorkbook";
import { createFourSheetTwoMotorWorkbook } from "../projects/fourSheetTwoMotorWorkbook";
import { createFourSheetAnalogLevelWorkbook } from "../projects/fourSheetAnalogLevelWorkbook";
import { createFourSheetPneumaticWorkbook } from "../projects/fourSheetPneumaticWorkbook";
import { createFourSheetVfdFeederWorkbook } from "../projects/fourSheetVfdFeederWorkbook";
import { createThreeSheetPlcSensorWorkbook } from "../projects/threeSheetPlcSensorWorkbook";
import { removeProjectSheet, reorderProjectSheet } from "../projects/sheetManagement";
import { templateLibrary } from "../projects/templateLibrary";
import { SOURCE_BACKED_DOL_TEMPLATE_ID } from "../projects/sourcedDolTemplate";
import { verifyProjectTemplate } from "../projects/templateVerification";
import { isAnonymousUser, signOut } from "../services/auth";
import { accountRequest } from "../services/productAccount";
import { loadLatestCloudProject, saveCloudProject, saveUserPreferences } from "../services/cloudProjects";
import { supabaseClient } from "../services/supabase";
import { encodeCustomComponent, encodeProject, parseCustomComponentJson, parseProjectJson } from "../projects/projectSerialization";
import { editCustomTerminalContract } from "../projects/customTerminalEdit";
import { connectedComponentTerminals, replaceCatalogComponent } from "../projects/componentReplacement";
import { assignProjectCableCore, createProjectContinuation, extendProjectContinuation, findTerminalContinuation, introducedDriverConflict, removeProjectContinuation, updateProjectContinuation, type ProjectTerminalReference } from "../projects/projectContinuations";
import { exportMetricProfileDxf, metricSheetProfiles } from "../projects/metricProfileDxf";
import { prepareStandaloneSchematicSvg, snapshotSchematicSvg } from "../projects/schematicExport";
import { schematicPrintHtml, workbookPrintHtml } from "../projects/schematicPrint";
import { componentClearanceWarnings, cableScheduleTable, createProjectReport, createProjectWideReport, electricalValidationTable, panelCutoutTable, reportCsv, simulationResultsTable, wireReportTable, type ProjectReport, type ReportSection } from "../reports/projectReport";
import { initialDolState, transitionDol, type DolAction, type DolSimulationState } from "../simulation/dolSimulator";
import { compare, dacMilliamp, edgeTrigger, levelToMilliamp, logicGate, mathBlock, milliampToPlcRaw, normallyClosed, normallyOpen, outputCoil, setResetLatch, type Comparator, type LogicGate, type MathOperation } from "../simulation/controlLogic";
import { batteryStateOfCharge, compressorDeliveryLpm, cylinderPosition, damperPosition, directionalValve52, earthLeakageTripped, frlOutletPressureBar, gridTieClosed, humidistatOn, hydraulicCylinderForceN, inverterAcPowerW, lightCurtainClear, phaseHealthy, pumpFlowLpm, reliefValveOpen, safetyRelayEnergized, solarPowerW, thermostatOn, thermalStep, threePhaseCableLossW, threePhaseVoltageDropV, type Direction } from "../simulation/industrialDevices";
import type { FunctionalModelResult } from "../simulation/functionalModels";
import { createProjectRuntimeDocument, executeProjectCircuitModels } from "../simulation/projectCircuitModels";
import { advanceCircuitClock, resetCircuitClock, setCircuitBooleanInput, setCircuitClimateInput, setCircuitLevelInput } from "../simulation/circuitClock";
import { RuntimeControls } from "../components/RuntimeControls";
import { CatalogTree } from "../components/CatalogTree";
import { ComponentSymbolPreview } from "../components/ComponentSymbolPreview";
import { LadderEditor } from "../components/LadderEditor";
import { LiveCopilot } from "../components/LiveCopilot";
import { copy, languages, type Locale } from "./localization";
import { HeaderUtilities } from "../components/HeaderUtilities";
import { MAX_PROJECT_SHEETS } from "../projects/projectLimits";
import { bindProjectExitPrompt } from "../projects/projectExitSave";
import { readCloudProjectSelection, rememberCloudProjectSelection, selectedCloudProjectId, type CloudProjectSelection } from "../services/cloudProjectSelection";
import { ProjectLibraryPanel } from "../components/ProjectLibraryPanel";
import { resolveTopLevelMenu, shouldCloseMenuOnPointerLeave, shouldCloseSiblingMenu, shouldPinProjectsMenuOnInteraction } from "./topLevelMenu";
import type { CircuitDocument, CircuitSheet, ComponentInstance, ElectricalProject, ProjectContinuation, SchematicAnnotation, SchematicGraphic, SchematicGraphicKind, SchematicGraphicPoint, TerminalDefinition, TerminalEndpoint, Wire } from "../types/electrical";
import { Schematic } from "../components/Schematic";
import { initialSchematicSymbolSize, terminalAnchors, endpointKey, terminalAnchorGridReference, terminalAnchorIndex, terminalGridReference } from "../cad/terminalAnchors";
import { ReversingLab } from "../components/ReversingLab";
import { StarDeltaLab } from "../components/StarDeltaLab";

type Theme = "dark" | "light";

// Unassigned legacy component/project records are quarantined; never adopted automatically.

function readCustomComponents(key: string): ComponentInstance[] {
  try {
    const entries: unknown = JSON.parse(window.localStorage.getItem(key) ?? "[]");
    if (!Array.isArray(entries)) return [];
    return entries.flatMap(entry => {
      try {
        if (typeof entry.id !== "string" || !entry.id.startsWith("saved-component-")) return [];
        return [{ ...parseCustomComponentJson(JSON.stringify(entry.file)), id: entry.id }];
      } catch { return []; }
    });
  } catch { return []; }
}


const fixedReferenceComponentIds = new Set(["supply", "breaker", "contactor", "overload", "motor", "control", "stop", "start"]);

const isUserSymbolDefinition = (definitionId: string) => definitionId === "user.indicator-lamp" || definitionId === "user.drawn-symbol";


const chromeControls = [["header", "Header"], ["menus", "Menus"], ["tools", "Toolbar"], ["library", "Component library"], ["properties", "Properties"], ["sheets", "Sheet tabs"], ["hud", "Canvas indicators"], ["dock", "Component and simulation dock"], ["overview", "Overview link"]] as const;

const studioPanelsKey = "electrocad.studio.panels.v3";
function readStudioPanels(): [boolean, boolean, boolean] {
  try {
    const value = JSON.parse(sessionStorage.getItem(studioPanelsKey) ?? "null");
    if (Array.isArray(value) && value.length === 3 && value.every(item => typeof item === "boolean")) {
      return [value[0], value[1], value[2]];
    }
  } catch { /* Storage may be unavailable. */ }
  return [false, false, true];
}

export function App({ locale = "en", onLocale = () => undefined }: { locale?: Locale; onLocale?: (value: Locale) => void } = {}) {
  const [workspace] = useState(() => new WorkspaceOwnership({getItem:key=>{try{return window.localStorage.getItem(key);}catch{return null;}},setItem:(key,value)=>window.localStorage.setItem(key,value)}));
  const [restoration]=useState(()=>new AccountRestoration({getItem:key=>window.localStorage.getItem(key),setItem:(key,value)=>window.localStorage.setItem(key,value),removeItem:key=>window.localStorage.removeItem(key)}));
  const renderAuthority=workspace.capture();
  const [initialPanels] = useState(readStudioPanels);
  const [project, setProject] = useState<ElectricalProject>(() => newProjectInstance(createBlankProject()));
  const latestProject = useRef(project);
  latestProject.current = project;
  const [activeSheetId, setActiveSheetId] = useState("sheet-1");
  const latestActiveSheetId = useRef(activeSheetId);
  latestActiveSheetId.current = activeSheetId;
  const [schematicZoom, setSchematicZoom] = useState(.85);
  const [freeCamera, setFreeCamera] = useState<DrawingCamera>({ center: { x: 550, y: 390 }, zoom: 1 });
  const [drawingViewport, setDrawingViewport] = useState({ width: 0, height: 0 });
  const drawingAreaRef = useRef<HTMLElement>(null);
  const [showGrid, setShowGrid] = useState(true);
  const [showGuideEditor, setShowGuideEditor] = useState(false);
  const [showGridEditor, setShowGridEditor] = useState(false);
  const [showPrintLayout, setShowPrintLayout] = useState(false);
  const [history, setHistory] = useState<ProjectHistory>({ undo: [], redo: [] });
  const [selectedComponentId, setSelectedComponentId] = useState("");
  const [selectedComponentIds, setSelectedComponentIds] = useState<string[]>([]);
  const [customComponents, setCustomComponents] = useState<ReturnType<typeof readCustomComponents>>([]);
  const [replacement, setReplacement] = useState<{ sheetId: string; componentId: string; definitionId: string } | null>(null);
  const [selectedDefinitionId, setSelectedDefinitionId] = useState("supply.three-phase");
  const [componentPanelOpen, setComponentPanelOpen] = useState(initialPanels[0]);
  const [rightPanelOpen, setRightPanelOpen] = useState(initialPanels[1]);
  const [search, setSearch] = useState("");
  const [theme, setTheme] = useInterfaceTheme();

  const [dirty, setDirty] = useState(false);
  const [lastSaveConfirmed,setLastSaveConfirmed]=useState(false);
  const savedStateRef=useRef({dirty,lastSaveConfirmed});savedStateRef.current={dirty,lastSaveConfirmed};
  const [ownedProjects,setOwnedProjects]=useState<{recovery:boolean;valid:()=>boolean;entries:{id:string;name:string;updatedAt:number}[]}|null>(null);
  const [manualSave,setManualSave]=useState<{snapshot:ElectricalProject;reference:ElectricalProject;valid:()=>boolean;preferred:SaveDestination|"";owner:User|null;expiredGuest:boolean}|null>(null);
  const [botOpen, setBotOpen] = useState(false);
  const [botActivation, setBotActivation] = useState(0);
  const [botUnread, setBotUnread] = useState(false);
  const [botEditsUnsaved, setBotEditsUnsaved] = useState(false);
  const [notice, setNotice] = useState("Blank canvas ready. Save locally or export to keep your work.");
  const [simulation, setSimulation] = useState<DolSimulationState>(() => initialDolState());
  const [isRunning, setIsRunning] = useState(false);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [wireMode, setWireMode] = useState(false);
  const componentClipboard = useRef<ComponentClipboard | null>(null);
  const [wireStart, setWireStart] = useState<TerminalEndpoint | null>(null);
  const [wireBends, setWireBends] = useState<Array<{ x: number; y: number }>>([]);
  const [alternateWireElbow, setAlternateWireElbow] = useState(false);
  const canToggleWireElbow = useRef(false);
  useEffect(() => { setWireBends([]); setAlternateWireElbow(false); }, [wireStart, wireMode, activeSheetId]);
  const [crossSheetContinuationMode, setCrossSheetContinuationMode] = useState(false);
  const [crossSheetContinuationStart, setCrossSheetContinuationStart] = useState<ProjectTerminalReference | null>(null);
  const [crossSheetContinuationExtendId, setCrossSheetContinuationExtendId] = useState("");
  const [wireBranchStart, setWireBranchStart] = useState<{ wireId: string; source: WireBranchSource; position: number } | null>(null);
  const [selectedWireId, setSingleWireId] = useState("");
  const [selectedWireIds, setSelectedWireIds] = useState<string[]>([]);
  const setSelectedWireId = (id: string) => { setSingleWireId(id); setSelectedWireIds([]); };
  const [selectedContinuationId, setSelectedContinuationId] = useState("");
  const [draggedSheetId, setDraggedSheetId] = useState("");
  const [componentContextMenu, setComponentContextMenu] = useState<{ componentId: string; x: number; y: number } | null>(null);
  const [quickInspector, setQuickInspector] = useState<{ sheetId: string; componentId: string; x: number; y: number } | null>(null);
  const [wireRouteEditId, setWireRouteEditId] = useState("");
  const [selectedAnnotationId, setSelectedAnnotationId] = useState("");
  const [annotationMode, setAnnotationMode] = useState(false);
  const [textEditor, setTextEditor] = useState<{ annotation: SchematicAnnotation; sheetId: string; left: number; top: number } | null>(null);
  const [hiddenChrome, setHiddenChrome] = useState<string[]>([]);
  const [selectedGraphicId, setSelectedGraphicId] = useState("");
  const [selectedGraphicIds, setSelectedGraphicIds] = useState<string[]>([]);
  const [graphicMode, setGraphicMode] = useState<SchematicGraphicKind | "freehand" | null>(null);
  const [reconnectingWireId, setReconnectingWireId] = useState("");
  const [reconnectSide, setReconnectSide] = useState<"from" | "to">("to");
  const [placementDefinitionId, setPlacementDefinitionId] = useState("");
  const [catalogDragId, setCatalogDragId] = useState("");
  const [selectedTemplateId, setSelectedTemplateId] = useState(SOURCE_BACKED_DOL_TEMPLATE_ID);
  const [rightDockView, setRightDockView] = useState<"properties" | "runtime" | "diagnostics">("properties");
  const [reportsOpen, setReportsOpen] = useState(false);
  const [experiment, setExperiment] = useState<"star" | "reverse" | "plc" | "industrial">("star");
  const [labControls, setLabControls] = useState(false);
  const [labResults, setLabResults] = useState(false);
  const [labChrome, setLabChrome] = useState(true);
  const [consoleView, setConsoleView] = useState<"labs">("labs");
  const [consoleCollapsed, setConsoleCollapsed] = useState(initialPanels[2]);
  useEffect(() => {
    try { sessionStorage.setItem(studioPanelsKey, JSON.stringify([componentPanelOpen, rightPanelOpen, consoleCollapsed])); }
    catch { /* Studio still works without storage. */ }
  }, [componentPanelOpen, rightPanelOpen, consoleCollapsed]);
  const projectsMenuRef = useRef<HTMLDetailsElement | null>(null);
  const projectsMenuPinnedRef = useRef(false);
  const [projectsMenuOpen, setProjectsMenuOpen] = useState(false);
  const setProjectsMenuPinned = (pinned: boolean) => { projectsMenuPinnedRef.current = pinned; };
  const closeProjectsMenu = () => { setProjectsMenuPinned(false); setProjectsMenuOpen(false); if (projectsMenuRef.current) projectsMenuRef.current.open = false; };
  const [isLabPage, setIsLabPage] = useState(() => window.location.hash.toUpperCase() === "#LAB");
  const [plcInputA, setPlcInputA] = useState(false);
  const [plcInputB, setPlcInputB] = useState(false);
  const [plcPreviousInputA, setPlcPreviousInputA] = useState(false);
  const [plcLatch, setPlcLatch] = useState(false);
  const [plcGate, setPlcGate] = useState<LogicGate>("and");
  const [plcComparator, setPlcComparator] = useState<Comparator>("greater-than");
  const [plcMath, setPlcMath] = useState<MathOperation>("add");
  const [plcLeft, setPlcLeft] = useState(50);
  const [plcRight, setPlcRight] = useState(40);

  useEffect(() => {
    const syncLabRoute = () => setIsLabPage(window.location.hash.toUpperCase() === "#LAB");
    window.addEventListener("hashchange", syncLabRoute);
    return () => window.removeEventListener("hashchange", syncLabRoute);
  }, []);

  useEffect(() => {
    const closeMenus = () => { window.document.querySelectorAll<HTMLDetailsElement>(".menu-row details[open]").forEach((menu) => { menu.open = false; }); closeProjectsMenu(); };
    const onOutsidePress = (event: MouseEvent) => {
      if (!(event.target instanceof Element) || !event.target.closest(".menu-row")) closeMenus();
    };
    const onEscape = (event: KeyboardEvent) => { if (event.key === "Escape") { closeMenus(); setPlacementDefinitionId(""); setReconnectingWireId(""); setWireStart(null); } };
    window.document.addEventListener("pointerdown", onOutsidePress);
    window.document.addEventListener("keydown", onEscape);
    window.document.querySelectorAll<HTMLElement>(".menu-row summary, .tool-row button").forEach((control) => {
      if (!control.title) control.title = control.getAttribute("aria-label") ?? (control.innerText || control.textContent || "").trim();
    });
    return () => {
      window.document.removeEventListener("pointerdown", onOutsidePress);
      window.document.removeEventListener("keydown", onEscape);
    };
  }, []);
  const [levelPercent, setLevelPercent] = useState(50);
  const [industrialDirection, setIndustrialDirection] = useState<Direction>("hold");
  const [industrialPressureBar, setIndustrialPressureBar] = useState(100);
  const [industrialTemperatureC, setIndustrialTemperatureC] = useState(22);
  const [industrialSolarIrradiance, setIndustrialSolarIrradiance] = useState(800);
  const [industrialCableCurrentA, setIndustrialCableCurrentA] = useState(10);
  const [industrialSafetyA, setIndustrialSafetyA] = useState(true);
  const [industrialSafetyB, setIndustrialSafetyB] = useState(true);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const helpDialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (helpOpen) helpDialog.current?.showModal(); }, [helpOpen]);
  const [authOpen, setAuthOpen] = useState(false);
  const authDialog=useRef<HTMLDialogElement>(null);
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authMode, setAuthMode] = useState<"sign-in" | "register" | "reset-password">("sign-in");
  const [codeSent, setCodeSent] = useState(false);
  const [emailCode, setEmailCode] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [showAccountPassword, setShowAccountPassword] = useState(false);
  const authSubmitting = useRef(false);
  const accountChallenge=useRef(false);accountChallenge.current=authBusy||codeSent;
  const [guestState, setGuestState] = useState<"checking" | "active" | "expired" | "unavailable">("checking");
  const [guestRetry, setGuestRetry] = useState(0);
  const locked = !authUser && guestState !== "active";
  useEffect(()=>{const sync=()=>{const dialog=authDialog.current;if(!dialog)return;if(/^(#studio|#lab|#cad)$/i.test(window.location.hash)){if((authOpen||locked)&&!dialog.open)dialog.showModal();}else{dialog.close();authRequestVersion.current++;workspace.cancelTransfer();guestConsent.current=null;setAuthPassword("");setAuthOpen(false);setManualSave(null);setOwnedProjects(null);}};sync();window.addEventListener("hashchange",sync);return()=>window.removeEventListener("hashchange",sync);},[authOpen,locked]);
  const accessLocked = useRef(true);
  accessLocked.current = locked;
  const [authMessage, setAuthMessage] = useState("");
  const [cloudSelection, setCloudSelection] = useState<CloudProjectSelection | null>(null);
  const activeAuthUserId = useRef<string | null>(null);
  const activeAuthority=useRef<VerifiedSessionAuthority|null>(null),authorityDeadline=useRef(0),authorityTimer=useRef<number|undefined>(undefined),signingOut=useRef(false);
  const authEventVersion = useRef(0);
  const authRequestVersion=useRef(0), mayStartGuest=useRef(true);
  const denialChannel=useRef<BroadcastChannel|null>(null),lastDenial=useRef<string|null>(null);
  const installingSession=useRef<{access_token:string}|null>(null);
  const guestConsent=useRef<GuestTransferConsent|null>(null);
  const [offerGuestDraft,setOfferGuestDraft]=useState(false);
  const [authReady,setAuthReady]=useState(false);
  useEffect(() => {
    if(!authReady || authUser || authSubmitting.current || codeSent)return;
    let current = true;
    const version=authRequestVersion.current;
    void accountRequest({step:"status"}).then(result => {
      if(current && version===authRequestVersion.current && result.step === "verify" && result.mode) {
        setAuthMode(result.mode); setCodeSent(true);
      }
    }).catch(() => { /* An unavailable service grants no access. */ });
    return () => {current = false;};
  }, [authReady, authOpen, locked]);

  const retryVerified=useRef<null|(()=>void)>(null);
  const cloudProjectId = selectedCloudProjectId(cloudSelection, authUser?.id);
  const t = copy[locale],a=accountWords[locale];
  const anonymousSession = isAnonymousUser(authUser);

  const setComponentSelection = (componentId: string) => {
    setSelectedComponentId(componentId);
    setSelectedComponentIds(componentId ? [componentId] : []);
  };

  const activeSheet = project.sheets.find((sheet) => sheet.id === activeSheetId) ?? project.sheets[0];
  const document = activeSheet.document;
  const [runtimeDocument, setRuntimeDocument] = useState<CircuitDocument | null>(null);
  const isReferenceSheet = activeSheet.kind === "reference-dol";
  canToggleWireElbow.current = wireMode && !!wireStart && !wireBranchStart && !reconnectingWireId && !crossSheetContinuationMode && wireBends.length === 0 && !isReferenceSheet;
  const drawingGrid = document.drawingGrid ?? defaultDrawingGrid;
  const metricProfiles = useMemo(() => drawingGrid.units === "mm" ? metricSheetProfiles(document) : [], [document, drawingGrid.units]);
  const snapSpacing = drawingGrid.snapEnabled ? drawingGrid.snapSpacing : null;
  const currentZoom = isReferenceSheet ? schematicZoom : freeCamera.zoom;
  const freeView = !isReferenceSheet && drawingViewport.width > 0 && drawingViewport.height > 0
    ? cameraBounds(freeCamera, drawingViewport) : undefined;

  useEffect(() => {
    const viewport = drawingAreaRef.current?.querySelector<HTMLElement>(".schematic-wrap");
    if (!viewport || isReferenceSheet || isLabPage) return;
    const size = () => ({ width: viewport.clientWidth, height: viewport.clientHeight });
    const resize = new ResizeObserver(() => setDrawingViewport(size()));
    resize.observe(viewport);
    setDrawingViewport(size());
    const handlers = new AbortController();
    const options = { signal: handlers.signal };
    viewport.addEventListener("wheel", (event) => {
      if (!(event.target instanceof Element) || !event.target.closest("svg.schematic")) return;
      event.preventDefault();
      const dimensions = size();
      const bounds = viewport.getBoundingClientRect();
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? dimensions.height : 1;
      const dx = event.deltaX * unit, dy = event.deltaY * unit;
      setFreeCamera((camera) => !event.shiftKey && dy !== 0
        ? zoomDrawingAt(camera, dimensions, { x: event.clientX - bounds.left, y: event.clientY - bounds.top }, Math.max(MIN_FREE_ZOOM, Math.min(MAX_FREE_ZOOM, camera.zoom * Math.exp(-dy / 500))))
        : { ...camera, center: { x: camera.center.x + (dx || dy) / camera.zoom, y: camera.center.y } });
    }, { ...options, passive: false });
    let drag: { id: number; x: number; y: number } | undefined;
    let spaceHeld = false;
    let suppressClick = false;
    const releaseSpace = () => { spaceHeld = false; viewport.classList.remove("pan-ready"); };
    window.addEventListener("keydown", (event) => {
      if (accessLocked.current) return;
      if (event.code !== "Space" || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (event.target instanceof Element && event.target.closest("input, select, textarea, button, summary, a[href], [contenteditable], [role=button]:not([data-wire-terminal])")) return;
      if (!(viewport.matches(":hover") || viewport.contains(window.document.activeElement))) return;
      if (!canToggleWireElbow.current && event.target instanceof Element && event.target.closest("[data-wire-terminal]")) return;
      event.preventDefault();
      event.stopPropagation();
      if (canToggleWireElbow.current) {
        if (!event.repeat) setAlternateWireElbow(value => !value);
        return;
      }
      spaceHeld = true;
      viewport.classList.add("pan-ready");
    }, { ...options, capture: true });
    window.addEventListener("keyup", (event) => { if (event.code === "Space") releaseSpace(); }, options);
    window.addEventListener("blur", releaseSpace, options);
    viewport.addEventListener("pointerdown", (event) => {
      suppressClick = false;
      if (event.button !== 1 && !(spaceHeld && event.button === 0)) return;
      if (!(event.target instanceof Element) || !event.target.closest("svg.schematic")) return;
      event.preventDefault();
      event.stopPropagation();
      suppressClick = event.button === 0;
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
      viewport.setPointerCapture(event.pointerId);
      viewport.classList.add("panning");
    }, { ...options, capture: true });
    viewport.addEventListener("pointermove", (event) => {
      if (drag?.id !== event.pointerId) return;
      const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
      setFreeCamera((camera) => ({ ...camera, center: { x: camera.center.x - dx / camera.zoom, y: camera.center.y - dy / camera.zoom } }));
    }, options);
    viewport.addEventListener("click", (event) => {
      if (!suppressClick) return;
      suppressClick = false;
      event.preventDefault();
      event.stopPropagation();
    }, { ...options, capture: true });
    viewport.addEventListener("lostpointercapture", () => { drag = undefined; viewport.classList.remove("panning"); }, options);
    return () => { handlers.abort(); resize.disconnect(); viewport.classList.remove("pan-ready", "panning"); };
  }, [isReferenceSheet, isLabPage]);
  const isReferenceProject = project.sheets.length === 1 && isReferenceSheet;
  const selectedComponent = document.components.find((component) => component.id === selectedComponentId);
  const linkedPanelGraphics = selectedComponent ? project.sheets.flatMap(sheet =>
    (sheet.document.graphics ?? []).filter(graphic =>
      graphic.deviceLink?.sheetId === activeSheet.id && graphic.deviceLink.componentId === selectedComponent.id,
    ).map(graphic => ({ sheetId: sheet.id, sheetName: sheet.name, graphic }))) : [];
  const footprintIssues = useMemo(() => {
    const deviceIdsBySheet = new Map(project.sheets.map(sheet => [sheet.id, new Set(sheet.document.components.map(({ id }) => id))]));
    return project.sheets.flatMap(sheet => (sheet.document.graphics ?? []).flatMap(graphic => {
      const link = graphic.deviceLink;
      if (!link) return [];
      const missing = !deviceIdsBySheet.get(link.sheetId)?.has(link.componentId);
      if (!missing && !graphic.footprintReviewRequired) return [];
      return [{ sheetId: sheet.id, sheetName: sheet.name, graphic, missing }];
    }));
  }, [project.sheets]);
  const stackScope = document.useDraftingLayerOrder
    ? document.components.filter(({ layerId }) => layerId === selectedComponent?.layerId)
    : document.components;
  const contextComponent = componentContextMenu ? document.components.find((component) => component.id === componentContextMenu.componentId) : undefined;
  const selectedWire = document.wires.find((wire) => wire.id === selectedWireId);
  useEffect(() => {
    if (isReferenceSheet) return;
    const hidden = new Set(document.draftingLayers?.filter((layer) => layer.hidden).map((layer) => layer.id));
    if (hidden.size === 0) return;
    if (document.components.some(({ id, layerId }) => hidden.has(layerId ?? "") && (id === selectedComponentId || selectedComponentIds.includes(id)))) {
      setSelectedComponentId("");
      setSelectedComponentIds([]);
    }
    if (selectedWire?.layerId && hidden.has(selectedWire.layerId)) {
      setSelectedWireId("");
      setWireRouteEditId("");
    }
  }, [document, isReferenceSheet, selectedComponentId, selectedComponentIds, selectedWire]);
  const selectedContinuation = project.continuations?.find((item) => item.id === selectedContinuationId);
  const selectedAnnotation = document.annotations?.find((annotation) => annotation.id === selectedAnnotationId);
  const selectedGraphic = document.graphics?.find((graphic) => graphic.id === selectedGraphicId);
  const customComponentsById = useMemo(() => new Map(customComponents.map(component => [component.id, component])), [customComponents]);
  const customDefinitions = useMemo(() => customComponents.map(component => {
    const base = catalogById.get(component.definitionId)!;
    return { ...base, id: component.id, name: component.displayName || base.name, category: "My Components",
      terminals: component.customTerminals ?? base.terminals, propertiesSchema: component.properties };
  }), [customComponents]);
  const libraryDefinitions = useMemo(() => new Map([...componentLibraryById, ...customDefinitions.map(definition => [definition.id, definition] as const)]), [customDefinitions]);
  const selectedDefinition = libraryDefinitions.get(selectedDefinitionId) ?? componentLibraryCatalog[0];
  const selectedTemplate = templateLibrary.find((template) => template.id === selectedTemplateId) ?? templateLibrary.find((template) => template.id === SOURCE_BACKED_DOL_TEMPLATE_ID)!;
  const selectedTemplateVerification = useMemo(() => verifyProjectTemplate(selectedTemplate, catalogById), [selectedTemplate]);
  const topologyIssues = useMemo(() => validateCircuit(document, catalogById), [document]);
  const report = useMemo(() => createProjectReport(document, catalogById), [document]);
  const { sheets, continuations } = project;
  const projectReport = useMemo(() => createProjectWideReport({ sheets, continuations }, catalogById), [sheets, continuations]);
  const panelGeometryIssues = useMemo(() => projectReport.validation.filter(({ code }) =>
    code.startsWith("panel-outline-") || code === "panel-envelope-overlap" || code.startsWith("panel-installation-clearance") ||
    code.startsWith("panel-cutout-")), [projectReport]);
  const circuitModelRuns = useMemo(() => executeProjectCircuitModels(project, catalogById, runtimeDocument ? undefined : activeSheet.id, runtimeDocument), [project, activeSheet.id, runtimeDocument]);
  const activeSheetModelRuns = circuitModelRuns.filter((run) => run.sheetId === activeSheet.id);
  const symbolStates = new Map(activeSheetModelRuns.map(({ componentId, evaluatedProperties }) => [componentId, evaluatedProperties]));
  const litIndicatorIds = new Set(activeSheetModelRuns.filter((run) => run.modelId === "indicator-lamp-v1" && run.evaluatedProperties.runtimeLampLit === true).map((run) => run.componentId));
  const selectedPlcRun = activeSheetModelRuns.find((run) => run.componentId === selectedComponentId && run.modelId === "catalog-plc-digital-io");
  const ladderPreviewInputs = selectedPlcRun && !selectedPlcRun.output.error ? { input0: selectedPlcRun.evaluatedProperties.inputA === true, input1: selectedPlcRun.evaluatedProperties.inputB === true, q0: selectedPlcRun.evaluatedProperties.runtimeQ0 === true, q1: selectedPlcRun.evaluatedProperties.runtimeQ1 === true || selectedPlcRun.evaluatedProperties.output1 === true, previousInput0: selectedPlcRun.evaluatedProperties.runtimeInput0Previous === true, previousInput1: selectedPlcRun.evaluatedProperties.runtimeInput1Previous === true, analogInput0: Number(selectedPlcRun.evaluatedProperties.analogInput0 ?? 0), analogInput1: Number(selectedPlcRun.evaluatedProperties.analogInput1 ?? 0), registers: Array.from({ length: 8 }, (_, index) => Number(selectedPlcRun.evaluatedProperties[`runtimeD${index}`] ?? 0)), memory: Array.from({ length: 8 }, (_, index) => selectedPlcRun.evaluatedProperties[`runtimeM${index}`] === true), timers: Object.fromEntries([0, 1, 2, 3].map((index) => [`T${index}`, { elapsedSeconds: Number(selectedPlcRun.evaluatedProperties[`runtimeT${index}Elapsed`] ?? 0), done: selectedPlcRun.evaluatedProperties[`runtimeT${index}Done`] === true }])), deltaSeconds: 0.1 } : undefined;
  const controlLab = useMemo(() => {
    const milliamp = levelToMilliamp(levelPercent);
    const raw = milliampToPlcRaw(milliamp);
    const comparison = compare(plcComparator, plcLeft, plcRight);
    const logic = logicGate(plcGate, [plcInputA, plcInputB]);
    return { milliamp, raw, comparison, logic, coil: outputCoil(logic && comparison), edges: edgeTrigger(plcPreviousInputA, plcInputA), math: mathBlock(plcMath, plcLeft, plcRight), dac: dacMilliamp(raw) };
  }, [levelPercent, plcComparator, plcGate, plcInputA, plcInputB, plcLeft, plcMath, plcPreviousInputA, plcRight]);
  const industrialLab = useMemo(() => {
    const extend = industrialDirection === "extend";
    const retract = industrialDirection === "retract";
    const valve = directionalValve52(extend, retract, "hold");
    const temperatureNext = thermalStep(industrialTemperatureC, 20, thermostatOn(industrialTemperatureC, 21, 2, false) ? 1200 : 0, 180, 12_000, 12, 1);
    const solarW = solarPowerW(industrialSolarIrradiance, 2, 0.2);
    return {
      valve, cylinder: cylinderPosition(50, valve, 1, 4), pumpLpm: pumpFlowLpm(10, 1000), forceN: hydraulicCylinderForceN(industrialPressureBar, 50), reliefOpen: reliefValveOpen(industrialPressureBar, 180), frlBar: frlOutletPressureBar(8, 6, 0.4), compressorLpm: compressorDeliveryLpm(120, extend || retract), temperatureNext, thermostat: thermostatOn(industrialTemperatureC, 21, 2, false), humidistat: humidistatOn(65, 60, 4, false), damper: damperPosition(30, industrialTemperatureC > 23 ? 100 : 20, 1, 10), solarW, batterySoc: batteryStateOfCharge(60, solarW / 48, 100, 1 / 60), inverterW: inverterAcPowerW(solarW, 0.93, 1000), gridTie: gridTieClosed(true, 0.05), safety: safetyRelayEnergized(industrialSafetyA, industrialSafetyB, true), curtainClear: lightCurtainClear(false), phaseHealthy: phaseHealthy(true, true, true), leakageTrip: earthLeakageTripped(12, 30), voltageDrop: threePhaseVoltageDropV(industrialCableCurrentA, 100, 1.5), cableLoss: threePhaseCableLossW(industrialCableCurrentA, 100, 1.5),
    };
  }, [industrialCableCurrentA, industrialDirection, industrialPressureBar, industrialSafetyA, industrialSafetyB, industrialSolarIrradiance, industrialTemperatureC]);
  const searchCatalog = useMemo(() => indexComponentCatalog([...componentLibraryCatalog, ...customDefinitions]), [customDefinitions]);
  const filteredCatalog = useMemo(() => searchCatalog(search), [searchCatalog, search]);

  useEffect(() => {
    window.document.documentElement.dataset.theme = theme;
  }, [theme]);

  function clearOwnedWorkspace(nextOwner: string | null, consent: GuestTransferConsent | null = null, force=false) {
    if(!workspace.transition(nextOwner,JSON.stringify(encodeProject(latestProject.current)),consent,force))return;
    accessLocked.current=true;window.document.querySelectorAll("iframe[data-electro-owned-print]").forEach(frame=>frame.remove());activeAuthority.current=null;authorityDeadline.current=0;window.clearTimeout(authorityTimer.current);
    const blank=newProjectInstance(createBlankProject());latestProject.current=blank;latestActiveSheetId.current=blank.sheets[0].id;
    setProject(blank);setActiveSheetId(blank.sheets[0].id);setHistory({undo:[],redo:[]});componentClipboard.current=null;
    setComponentSelection("");setSelectedWireId("");setSelectedContinuationId("");setSelectedAnnotationId("");setSelectedGraphicId("");setSelectedGraphicIds([]);
    setComponentContextMenu(null);setQuickInspector(null);setReplacement(null);setPlacementDefinitionId("");setCatalogDragId("");setSearch("");setFavorites([]);setSelectedDefinitionId("supply.three-phase");setDraggedSheetId("");setAlternateWireElbow(false);canToggleWireElbow.current=false;
    setWireMode(false);setWireStart(null);setWireBends([]);setWireBranchStart(null);setWireRouteEditId("");setReconnectingWireId("");setCrossSheetContinuationMode(false);setCrossSheetContinuationStart(null);setCrossSheetContinuationExtendId("");
    setAnnotationMode(false);setGraphicMode(null);setRuntimeDocument(null);setSimulation(initialDolState());setIsRunning(false);
    setCloudSelection(null);setManualSave(null);setOwnedProjects(null);setLastSaveConfirmed(false);setDirty(false);setBotEditsUnsaved(false);setBotOpen(false);setBotUnread(false);setBotActivation(0);setReportsOpen(false);setShowPrintLayout(false);closeProjectsMenu();
    setShowGuideEditor(false);setShowGridEditor(false);setRightDockView("properties");setPlcInputA(false);setPlcInputB(false);setPlcPreviousInputA(false);setPlcLatch(false);
    setLevelPercent(50);setIndustrialDirection("hold");setIndustrialPressureBar(100);setIndustrialTemperatureC(22);setIndustrialSolarIrradiance(800);setIndustrialCableCurrentA(10);setIndustrialSafetyA(true);setIndustrialSafetyB(true);
    setAuthEmail("");setAuthPassword("");setEmailCode("");setCodeSent(false);setAuthBusy(false);
    setNotice(({en:"Workspace cleared. Open your own saved project or choose a file.",de:"Arbeitsbereich geleert. Eigenes Projekt oder eine Datei öffnen.",yo:"A ti ṣàlàfo ibi iṣẹ́. Ṣí iṣẹ́ tirẹ tàbí yan fáìlì.",pcm:"Workspace clear. Open your own saved project or choose file."})[locale]);
    setCustomComponents(nextOwner?readCustomComponents(workspace.key("components")):[]);
  }
  function dismissAccount(){setEmailCode("");setShowAccountPassword(false);workspace.cancelTransfer();guestConsent.current=null;setOfferGuestDraft(false);setAuthPassword("");setAuthOpen(false);}
  function captureAuthority(){const ticket=workspace.capture(),owner=workspace.owner,epoch=activeAuthority.current?.sessionEpoch;return()=>ticket()&&(owner===null||activeAuthority.current?.userId===owner&&activeAuthority.current.sessionEpoch===epoch&&performance.now()<authorityDeadline.current);}
  function activateVerifiedUser(user: User, authority:VerifiedSessionAuthority, consent: GuestTransferConsent | null = null){
    if(authority.userId!==user.id||!restoration.canRestore(user.id)){setAuthMessage(a.browserUnavailable);return false;}
    const changedEpoch=activeAuthority.current!==null&&activeAuthority.current.sessionEpoch!==authority.sessionEpoch;
    mayStartGuest.current=false;clearOwnedWorkspace(user.id,consent,changedEpoch);activeAuthUserId.current=user.id;activeAuthority.current=authority;
    authorityDeadline.current=authority.observedAt+(authority.expiresAt-authority.serverNow);window.clearTimeout(authorityTimer.current);
    const ticket=workspace.capture();authorityTimer.current=window.setTimeout(()=>{if(!ticket()||activeAuthority.current?.sessionEpoch!==authority.sessionEpoch)return;authRequestVersion.current++;activeAuthUserId.current=null;clearOwnedWorkspace(null,null,true);setAuthUser(null);setGuestState("expired");},Math.max(0,authorityDeadline.current-performance.now()));
    setAuthUser(user);setAuthReady(true);return true;
  }
  async function signOutAccount(){
    const closing=activeAuthority.current;authRequestVersion.current++;authEventVersion.current++;workspace.cancelTransfer();guestConsent.current=null;setOfferGuestDraft(false);mayStartGuest.current=false;
    const denial=restoration.deny();lastDenial.current=denial.previous;try{denialChannel.current?.postMessage({kind:"deny",previous:denial.previous});}catch{}
    activeAuthUserId.current=null;clearOwnedWorkspace(null,null,true);setAuthUser(null);setGuestState("expired");setAuthOpen(true);setAuthPassword("");setEmailCode("");
    const request=authRequestVersion.current,ticket=workspace.capture();let confirmed=true;
    try{await accountRequest({step:"cancel"});}catch{confirmed=false;}
    try{if(closing)await revokeCapturedSession(closing);}catch{confirmed=false;}
    if(request!==authRequestVersion.current||!ticket()||restoration.permit()!=="0")return;
    try{await supabaseClient().auth.stopAutoRefresh();signingOut.current=true;await signOut();}catch{confirmed=false;}finally{signingOut.current=false;if(request===authRequestVersion.current&&ticket()&&restoration.permit()==="0")restoration.clearCredential();}
    if(request===authRequestVersion.current&&ticket())setAuthMessage(confirmed?({en:"Signed out.",de:"Abgemeldet.",yo:"O ti jáde.",pcm:"You don sign out."})[locale]:({en:"Remote sign-out could not be confirmed. This browser remains locked; sign in again to continue.",de:"Remote-Abmeldung nicht bestätigt. Browser bleibt gesperrt; erneut anmelden.",yo:"A kò lè jẹ́rìí ìjáde lórí ẹ̀rọ ìpamọ́. Aṣàwákiri ṣì ti pa; tún wọlé.",pcm:"We no fit confirm remote sign-out. This browser stay locked; sign in again."})[locale]);
  }

  useEffect(() => {
    let active=true;let timer:number|undefined;
    const {data:{subscription}}=supabaseClient().auth.onAuthStateChange((event,session)=>{
      if(event==="SIGNED_OUT"&&signingOut.current)return;
      if(event==="SIGNED_IN"&&installingSession.current?.access_token&&installingSession.current.access_token===session?.access_token)return;
      const expectedPermit=restoration.permit();
      const version=++authEventVersion.current;authRequestVersion.current++;workspace.cancelTransfer();guestConsent.current=null;setOfferGuestDraft(false);window.clearTimeout(timer);
      if(!session||session.user.id!==workspace.owner){activeAuthUserId.current=null;clearOwnedWorkspace(null,null,true);setAuthUser(null);setGuestState("checking");}
      if(!session){setAuthReady(true);if(!mayStartGuest.current)setGuestState("expired");return;}
      timer=window.setTimeout(()=>{void verifiedAccount().catch(()=>null).then(account=>{
        if(!active||version!==authEventVersion.current)return;
        if(account&&restoration.resumeVerified(account.user.id,expectedPermit))activateVerifiedUser(account.user,account.authority);else{activeAuthUserId.current=null;clearOwnedWorkspace(null,null,true);setAuthUser(null);setGuestState("unavailable");setAuthReady(true);}
      });},0);
    });
    return()=>{active=false;window.clearTimeout(timer);subscription.unsubscribe();};
  }, []);

  useEffect(()=>{
    const changed=(event:StorageEvent)=>{
      if(event.key!==accountRestorationKey)return;
      if(event.newValue==="0"&&lastDenial.current===event.oldValue){restoration.block();return;}
      lastDenial.current=event.newValue==="0"?event.oldValue:null;
      const version=++authEventVersion.current;authRequestVersion.current++;workspace.cancelTransfer();guestConsent.current=null;setOfferGuestDraft(false);
      activeAuthUserId.current=null;clearOwnedWorkspace(null,null,true);setAuthUser(null);mayStartGuest.current=false;setGuestState("expired");
      const expected=restoration.permit();if(!restoration.owner(expected)){restoration.block();return;}
      void verifiedAccount().catch(()=>null).then(account=>{if(version!==authEventVersion.current)return;if(account&&restoration.resumeVerified(account.user.id,expected))activateVerifiedUser(account.user,account.authority);});
    };
    let channel:BroadcastChannel|null=null;
    if(typeof BroadcastChannel==="function")try{channel=new BroadcastChannel("adigunelectrocad.auth-denial");denialChannel.current=channel;channel.onmessage=event=>{
      const message=event.data;if(message?.kind!=="deny"||typeof message.previous!=="string"||lastDenial.current===message.previous)return;
      const current=restoration.permit();if(current!=="0"&&current!==message.previous)return;
      lastDenial.current=message.previous;restoration.block();authEventVersion.current++;authRequestVersion.current++;workspace.cancelTransfer();guestConsent.current=null;setOfferGuestDraft(false);
      activeAuthUserId.current=null;clearOwnedWorkspace(null,null,true);setAuthUser(null);mayStartGuest.current=false;setGuestState("expired");
    };}catch{}
    window.addEventListener("storage",changed);return()=>{window.removeEventListener("storage",changed);channel?.close();denialChannel.current=null;};
  },[]);

  // Keep failed revalidation locked in RAM; never install a response while hidden.
  useEffect(()=>{
    type Snapshot={project:ElectricalProject;owner:string;epoch:string;permit:string|null;sheet:string;dirty:boolean;confirmed:boolean;valid:()=>boolean};
    const gate=new ForegroundWorkspace<Snapshot>();
    const suspend=()=>{const authority=activeAuthority.current;
      if(!authority){gate.hide();return;}
      const snapshot=structuredClone(latestProject.current),sheet=latestActiveSheetId.current,permit=restoration.permit(),saveState=savedStateRef.current;
      authEventVersion.current++;authRequestVersion.current++;workspace.cancelTransfer();guestConsent.current=null;setOfferGuestDraft(false);
      activeAuthUserId.current=null;mayStartGuest.current=false;clearOwnedWorkspace(authority.userId,null,true);setAuthUser(null);setGuestState("checking");
      gate.hide({project:snapshot,owner:authority.userId,epoch:authority.sessionEpoch,permit,sheet,dirty:saveState.dirty,confirmed:saveState.lastSaveConfirmed,valid:workspace.capture()});
    };
    const resume=async()=>{if(window.document.visibilityState!=="visible"||accountChallenge.current)return;const ticket=gate.show();if(!ticket)return;const saved=ticket.snapshot,request=authRequestVersion.current;
      if(!saved.valid()||restoration.permit()!==saved.permit){gate.discard(saved);return;}
      const account=await verifiedAccount().catch(()=>null);
      if(!ticket.isCurrent()||window.document.visibilityState!=="visible"||request!==authRequestVersion.current)return;
      if(!saved.valid()||restoration.permit()!==saved.permit){gate.discard(saved);return;}
      if(!account){setGuestState("unavailable");return;}
      if(account.user.id!==saved.owner||account.authority.sessionEpoch!==saved.epoch){gate.discard(saved);clearOwnedWorkspace(null,null,true);setAuthUser(null);setGuestState("unavailable");return;}
      if(!restoration.resumeVerified(saved.owner,saved.permit)||!activateVerifiedUser(account.user,account.authority)){setGuestState("unavailable");return;}
      gate.discard(saved);latestProject.current=saved.project;setProject(saved.project);setActiveSheetId(saved.sheet);setDirty(saved.dirty);setLastSaveConfirmed(saved.confirmed);
    };
    retryVerified.current=()=>{void resume();};
    const visibility=()=>{if(window.document.visibilityState==="hidden")suspend();else void resume();};
    const shown=(event:PageTransitionEvent)=>{if(event.persisted){suspend();void resume();}};
    window.document.addEventListener("visibilitychange",visibility);window.addEventListener("pagehide",suspend);window.addEventListener("pageshow",shown);
    return()=>{retryVerified.current=null;window.document.removeEventListener("visibilitychange",visibility);window.removeEventListener("pagehide",suspend);window.removeEventListener("pageshow",shown);};
  },[]);

  useEffect(() => {
    if (authUser || !authReady || !mayStartGuest.current) return;
    let active = true;
    let timer: number | undefined;
    setGuestState("checking");
    void accountRequest({step: "guest", allowStart: true}).then(({step, remainingMs}) => {
      if (!active) return;
      if (step !== "guest" || typeof remainingMs !== "number" || !Number.isInteger(remainingMs) || remainingMs < 0 || remainingMs > 240000) throw new Error("Invalid guest trial");
      setGuestState(remainingMs ? "active" : "expired");
      if (remainingMs) timer = window.setTimeout(() => {
        if(!active)return;clearOwnedWorkspace(null,null,true);
        setGuestState("expired");
        setIsRunning(false);
      }, remainingMs);
    }).catch(() => { if (active) setGuestState("unavailable"); });
    return () => { active = false; window.clearTimeout(timer); };
  }, [authUser, authReady, guestRetry]);

  useEffect(() => {
    try { setCloudSelection(readCloudProjectSelection(window.localStorage, authUser?.id)); }
    catch { setCloudSelection(authUser ? { userId: authUser.id, projectId: "" } : null); }
  }, [authUser?.id]);

  useEffect(() => {
    if (!authUser || anonymousSession) return;
    const valid=captureAuthority(),authority=activeAuthority.current;
    if(authority)void saveUserPreferences(authUser.id, { theme, locale, favorites },valid,authority.accessToken).catch(() => undefined);
  }, [authUser, anonymousSession, favorites, locale, theme]);

  useEffect(() => {
    setRuntimeDocument(null);
    setIsRunning(false);
  }, [project]);

  useEffect(() => {
    if (!isRunning) return;
    const timer = window.setInterval(() => {
      if (isReferenceProject) setSimulation((state) => transitionDol(state, "tick", 100));
      else setRuntimeDocument((state) => advanceCircuitClock(state ?? resetCircuitClock(createProjectRuntimeDocument(project), catalogById), catalogById, 0.1));
    }, 100);
    return () => window.clearInterval(timer);
  }, [isRunning, isReferenceProject, project]);

  useEffect(() => bindProjectExitPrompt(window, () => dirty || botEditsUnsaved, () => {
    workspace.checkpoint(JSON.stringify(encodeProject(latestProject.current)));
    const blank = newProjectInstance(createBlankProject());
    latestProject.current = blank;
    setProject(blank);
    setActiveSheetId(blank.sheets[0].id);
    setHistory({ undo: [], redo: [] });
    setSelectedComponentId("");
    setSelectedComponentIds([]);
    setSelectedWireId("");
    setSelectedContinuationId("");
    setSelectedAnnotationId("");
    setSelectedGraphicId("");
    setSelectedGraphicIds([]);
    setComponentContextMenu(null);
    setWireMode(false);
    setWireStart(null);
    setWireBranchStart(null);
    setCrossSheetContinuationMode(false);
    setCrossSheetContinuationStart(null);
    setCrossSheetContinuationExtendId("");
    setReconnectingWireId("");
    setWireRouteEditId("");
    setAnnotationMode(false);
    setGraphicMode(null);
    setRuntimeDocument(null);
    setSimulation(initialDolState());
    setIsRunning(false);
    setDirty(false);
    setBotEditsUnsaved(false);
    setLastSaveConfirmed(false);setNotice("Blank canvas ready. Saved projects remain available in Projects.");
  }), [dirty, botEditsUnsaved]);

  useEffect(()=>{if((dirty||botEditsUnsaved)&&latestProject.current===project)workspace.checkpoint(JSON.stringify(encodeProject(project)));},[project,dirty,botEditsUnsaved]);

  const recordEdit = (next: ElectricalProject) => {
    setHistory((state) => recordProjectEdit(state, project));
    setProject(next);
    setDirty(true);
  };

  const updateDocument = (next: CircuitDocument, saveHistory = true) => {
    const lockedReason = lockedDraftingEditReason(document, next);
    if (lockedReason) { setNotice(lockedReason); return false; }
    const replaced = replaceSheetDocument(project, activeSheet.id, next);
    const anchors = terminalAnchorIndex(next);
    const nextProject = replaced.continuations ? {
      ...replaced,
      continuations: replaced.continuations.flatMap((continuation) => {
        const points = continuation.points.flatMap((point) => {
          if (point.sheetId !== activeSheet.id) return [point];
          const component = next.components.find((item) => item.id === point.endpoint.componentId);
          const definition = component && catalogById.get(component.definitionId);
          const terminalExists = (component?.customTerminals ?? definition?.terminals)?.some((terminal) => terminal.id === point.endpoint.terminalId);
          if (!terminalExists) return [];
          const anchor = anchors.get(endpointKey(point.endpoint));
          return [{ ...point, gridReference: anchor ? terminalAnchorGridReference(anchor) : point.gridReference }];
        });
        if (points.length < 2) return [];
        return [{ ...continuation, points: points.map((point, index) => ({ ...point, role: index === 0 ? "source" as const : index === points.length - 1 ? "destination" as const : "continuation" as const })) }];
      }),
    } : replaced;
    if (next.wires !== document.wires) {
      const conflict = introducedDriverConflict(project, nextProject);
      if (conflict) { setNotice(conflict); return false; }
    }
    if (selectedContinuationId && !nextProject.continuations?.some((item) => item.id === selectedContinuationId)) setSelectedContinuationId("");
    if (saveHistory) recordEdit(nextProject);
    else setProject(nextProject);
    return true;
  };

  const showSelectionProperties = () => {
    setRightDockView("properties");
    if (isReferenceSheet || componentPanelOpen || !consoleCollapsed) setRightPanelOpen(true);
  };

  const selectContinuation = (continuationId: string) => {
    showSelectionProperties();
    setSelectedContinuationId(continuationId);
    setComponentSelection("");
    setSelectedWireId("");
    setSelectedAnnotationId("");
    setSelectedGraphicId(""); setSelectedGraphicIds([]);
    setAnnotationMode(false); setGraphicMode(null); setWireMode(false); setWireStart(null);
    setCrossSheetContinuationMode(false); setCrossSheetContinuationStart(null); setCrossSheetContinuationExtendId("");
  };

  const updateSelectedContinuation = (edit: Partial<Pick<ProjectContinuation, "label" | "conductorColor">>) => {
    if (!selectedContinuation) return;
    const next = updateProjectContinuation(project, selectedContinuation.id, edit);
    if (next !== project) recordEdit(next);
  };

  const updateSelectedCableCore = (assignment: NonNullable<ProjectContinuation["cableCore"]> | null) => {
    if (!selectedContinuation) return "Select an existing continuation.";
    const result = assignProjectCableCore(project, selectedContinuation.id, assignment);
    if (!result.ok) return result.reason;
    if (result.project !== project) recordEdit(result.project);
  };

  const removeSelectedContinuation = () => {
    if (!selectedContinuation) return;
    recordEdit(removeProjectContinuation(project, selectedContinuation.id));
    setSelectedContinuationId("");
    setNotice("Project continuation removed. Its components and local wires remain.");
  };

  const selectComponent = (componentId: string, additive = false) => {
    setPlacementDefinitionId("");
    showSelectionProperties();
    if (additive && !isReferenceSheet) {
      const next = toggleComponentSelection(selectedComponentIds, componentId);
      setSelectedComponentIds(next);
      setSelectedComponentId(next.includes(componentId) ? componentId : next[0] ?? "");
    } else setComponentSelection(componentId);
    setSelectedWireId("");
    setSelectedContinuationId("");
    setSelectedAnnotationId("");
    setSelectedGraphicId(""); setSelectedGraphicIds([]);
    setGraphicMode(null);
    setReconnectingWireId("");
  };

  const openComponentContextMenu = (componentId: string, clientX: number, clientY: number) => {
    selectComponent(componentId);
    setComponentContextMenu({
      componentId,
      x: Math.max(8, Math.min(clientX, window.innerWidth - 220)),
      y: Math.max(8, Math.min(clientY, window.innerHeight - 240)),
    });
  };

  useEffect(() => {
    if (!componentContextMenu) return;
    const dismiss = (event: globalThis.PointerEvent) => {
      if (event.target instanceof Element && event.target.closest(".component-context-menu")) return;
      setComponentContextMenu(null);
    };
    const dismissOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setComponentContextMenu(null);
    };
    window.addEventListener("pointerdown", dismiss);
    window.addEventListener("keydown", dismissOnEscape);
    return () => {
      window.removeEventListener("pointerdown", dismiss);
      window.removeEventListener("keydown", dismissOnEscape);
    };
  }, [componentContextMenu]);

  const selectComponents = (componentIds: string[], additive: boolean, wireIds: string[] = []) => {
    showSelectionProperties();
    setSelectedContinuationId("");
    const next = additive ? [...new Set([...selectedComponentIds, ...componentIds])] : componentIds;
    setSelectedComponentIds(next);
    setSelectedComponentId(next.at(-1) ?? "");
    setSingleWireId("");
    setSelectedWireIds(additive ? [...new Set([...selectedWireIds, ...(selectedWireId ? [selectedWireId] : []), ...wireIds])] : wireIds);
    setSelectedAnnotationId("");
    setSelectedGraphicId(""); setSelectedGraphicIds([]);
    setGraphicMode(null);
    setReconnectingWireId("");
  };

  const selectWire = (wireId: string) => {
    showSelectionProperties();
    setSelectedContinuationId("");
    setSelectedWireId(wireId);
    setWireRouteEditId("");
    setComponentSelection("");
    setWireMode(false);
    setWireStart(null);
    setWireBranchStart(null);
    setCrossSheetContinuationMode(false);
    setCrossSheetContinuationStart(null);
    setReconnectingWireId("");
    setSelectedAnnotationId("");
    setSelectedGraphicId(""); setSelectedGraphicIds([]);
    setGraphicMode(null);
  };

  const selectAnnotation = (id: string) => {
    showSelectionProperties();
    setSelectedContinuationId("");
    setSelectedAnnotationId(id);
    setComponentSelection("");
    setSelectedWireId("");
    setAnnotationMode(false);
    setSelectedGraphicId(""); setSelectedGraphicIds([]);
    setGraphicMode(null);
  };

  const selectGraphic = (id: string, additive = false) => {
    showSelectionProperties();
    setSelectedContinuationId("");
    const nextIds = additive
      ? selectedGraphicIds.includes(id) ? selectedGraphicIds.filter((item) => item !== id) : [...selectedGraphicIds, id]
      : [id];
    setSelectedGraphicIds(nextIds);
    setSelectedGraphicId(nextIds.at(-1) ?? "");
    setComponentSelection("");
    setSelectedWireId("");
    setSelectedAnnotationId("");
    setGraphicMode(null);
  };

  const openTextEditor = (annotation: SchematicAnnotation, clientX: number, clientY: number) => {
    setTextEditor({ annotation, sheetId: activeSheet.id,
      left: Math.max(8, Math.min(clientX, window.innerWidth - 288)),
      top: Math.max(8, Math.min(clientY, window.innerHeight - 190)) });
  };

  const addAnnotationAt = (x: number, y: number, clientX: number, clientY: number) => {
    if (isReferenceSheet || !annotationMode) return;
    setAnnotationMode(false);
    openTextEditor({ id: crypto.randomUUID(), text: "", x, y, color: "#19324f" }, clientX, clientY);
  };

  const updateSelectedAnnotation = (patch: Partial<Pick<SchematicAnnotation, "text" | "color" | "x" | "y" | "fontSize" | "rotation" | "textAnchor" | "fontWeight" | "lineSpacing" | "fontStyle" | "backgroundColor">>) => {
    if (!selectedAnnotation) return;
    const next = { ...selectedAnnotation, ...patch };
    const lines = next.text.split(/\r?\n/);
    if (!next.text.trim() || next.text.length > 500 || lines.length > 8 || lines.some((line) => line.length > 160) || !/^#[0-9a-f]{6}$/i.test(next.color) || (next.backgroundColor !== undefined && !/^#[0-9a-f]{6}$/i.test(next.backgroundColor)) || !Number.isFinite(next.fontSize ?? 18) || (next.fontSize ?? 18) < 8 || (next.fontSize ?? 18) > 48 || !Number.isFinite(next.rotation ?? 0) || (next.rotation ?? 0) < 0 || (next.rotation ?? 0) >= 360 || ![400, 600, 700].includes(next.fontWeight ?? 600) || !Number.isFinite(next.lineSpacing ?? 1.2) || (next.lineSpacing ?? 1.2) < 1 || (next.lineSpacing ?? 1.2) > 3 || !["normal", "italic"].includes(next.fontStyle ?? "normal")) {
      setNotice("Annotation text, color, size, or rotation is outside its allowed range.");
      return;
    }
    updateDocument({ ...document, annotations: (document.annotations ?? []).map((item) => item.id === next.id ? next : item), revision: document.revision + 1 });
  };

  const removeSelectedAnnotation = () => {
    if (!selectedAnnotation) return;
    updateDocument({ ...document, annotations: (document.annotations ?? []).filter((item) => item.id !== selectedAnnotation.id), revision: document.revision + 1 });
    setSelectedAnnotationId("");
    setNotice("Text annotation removed. Use Undo to restore it.");
  };

  const addGraphic = (kind: SchematicGraphicKind, x1: number, y1: number, x2: number, y2: number, points?: SchematicGraphicPoint[]) => {
    if (isReferenceSheet) return;
    if ((document.graphics?.length ?? 0) >= 2000) { setNotice("This sheet has reached the 2,000 drawing-graphic limit."); return; }
    const graphic: SchematicGraphic = { id: `graphic-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, name: `${kind[0].toUpperCase()}${kind.slice(1)} ${(document.graphics?.length ?? 0) + 1}`, kind, x1, y1, x2, y2, ...(points ? { points } : {}), color: "#1565c0", fillColor: null, strokeWidth: 2 };
    updateDocument({ ...document, graphics: [...(document.graphics ?? []), graphic], revision: document.revision + 1 });
    selectGraphic(graphic.id);
    setNotice(`${graphic.name} drawn. It is drafting geometry and does not create an electrical connection.`);
  };

  const applyGraphicProfile = (points: SchematicGraphicPoint[]) => {
    if (!selectedGraphic || (selectedGraphic.kind !== "rectangle" && selectedGraphic.kind !== "polygon")) return;
    const next = setSchematicGraphicProfile(selectedGraphic, points, "polygon");
    if (next === selectedGraphic) return;
    updateDocument({ ...document, graphics: (document.graphics ?? []).map(graphic => graphic.id === next.id ? next : graphic), revision: document.revision + 1 });
  };

  const addMountingMarks = (marks: SchematicGraphic[]) => {
    const graphics = document.graphics ?? [];
    const bounds = ["x1", "y1", "x2", "y2"] as const;
    const needed = marks.filter(mark => !graphics.some(graphic => graphic.kind === mark.kind &&
      bounds.every(key => Math.abs(graphic[key] - mark[key]) < 1e-8)));
    if (!needed.length) { setNotice("These mounting marks are already drawn."); return; }
    if (graphics.length + needed.length > 2000) { setNotice("This sheet has reached the 2,000 drawing-graphic limit."); return; }
    updateDocument({ ...document, graphics: [...graphics, ...needed], revision: document.revision + 1 });
  };

  const updateSelectedGraphic = (patch: Partial<Pick<SchematicGraphic, "name" | "color" | "fillColor" | "strokeWidth" | "deviceLink" | "labelHidden" | "footprintReviewRequired" | "panelCutout" | "panelBoundary">>) => {
    if (!selectedGraphic) return;
    const next = { ...selectedGraphic, ...patch };
    const priorLink = selectedGraphic.deviceLink;
    if (priorLink && next.deviceLink && (priorLink.sheetId !== next.deviceLink.sheetId || priorLink.componentId !== next.deviceLink.componentId)) {
      next.footprintReviewRequired = true;
    }
    if (!next.deviceLink || !next.footprintReviewRequired) delete next.footprintReviewRequired;
    if (!next.panelCutout || patch.panelBoundary) delete next.panelCutout;
    if (!next.panelBoundary || patch.panelCutout) delete next.panelBoundary;
    if (!next.name.trim() || next.name.length > 80 || !/^#[0-9a-f]{6}$/i.test(next.color) || (next.fillColor !== null && next.fillColor !== undefined && !/^#[0-9a-f]{6}$/i.test(next.fillColor)) || !Number.isFinite(next.strokeWidth) || next.strokeWidth < 1 || next.strokeWidth > 12) {
      setNotice("Graphic names are limited to 80 characters; color and stroke width must be valid.");
      return;
    }
    updateDocument({ ...document, graphics: (document.graphics ?? []).map((item) => item.id === next.id ? next : item), revision: document.revision + 1 });
  };

  const makeComponentFromGraphic = () => {
    if (!selectedGraphic || isReferenceSheet) return;
    const selectedGraphics = (document.graphics ?? []).filter((graphic) => selectedGraphicIds.includes(graphic.id));
    if (!selectedGraphics.length) return;
    const definition = catalogById.get("user.drawn-symbol");
    if (!definition) return;
    const points = selectedGraphics.flatMap((graphic) => graphic.points ?? [{ x: graphic.x1, y: graphic.y1 }, { x: graphic.x2, y: graphic.y2 }]);
    const xs = points.map((point) => point.x); const ys = points.map((point) => point.y);
    const x = Math.round(((Math.min(...xs) + Math.max(...xs)) / 2) / 20) * 20;
    const y = Math.round(((Math.min(...ys) + Math.max(...ys)) / 2) / 20) * 20;
    const usedReferences = new Set(document.components.map((component) => component.reference.toLowerCase()));
    let suffix = 1;
    while (usedReferences.has(`${definition.referencePrefix}${suffix}`.toLowerCase())) suffix++;
    const instance: ComponentInstance = {
      id: `user-drawn-symbol-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      definitionId: definition.id, reference: `${definition.referencePrefix}${suffix}`,
      displayName: selectedGraphic.name, x, y, rotation: 0,
      properties: { ...definition.propertiesSchema },
      customSymbolGraphics: schematicGraphicsToSymbolGraphics(selectedGraphics),
    };
    if (!canPlaceComponent([...document.components, instance], instance.id, x, y, undefined, undefined, placementLayout(document))) {
      setNotice("Move this drawing to clear symbol space before converting it into a component.");
      return;
    }
    updateDocument({ ...document, components: [...document.components, instance], graphics: (document.graphics ?? []).filter((graphic) => !selectedGraphicIds.includes(graphic.id)), revision: document.revision + 1 });
    selectComponent(instance.id);
    setNotice(`${selectedGraphics.length} drafted shape${selectedGraphics.length === 1 ? "" : "s"} converted to ${instance.reference}. Edit its name and terminals in Properties, or duplicate it to reuse the symbol.`);
  };

  const moveGraphic = (id: string, deltaX: number, deltaY: number) => {
    const graphic = document.graphics?.find((item) => item.id === id);
    if (!graphic) return;
    const snap = (value: number) => snapDrawingCoordinate(value, snapSpacing);
    const dx = snap(deltaX); const dy = snap(deltaY);
    if (!dx && !dy) return;
    const moving = new Set(selectedGraphicIds.includes(id) ? selectedGraphicIds : [id]);
    if (moving.size === 1) selectGraphic(id);
    updateDocument({ ...document, graphics: (document.graphics ?? []).map((item) => moving.has(item.id) ? { ...item, x1: item.x1 + dx, x2: item.x2 + dx, y1: item.y1 + dy, y2: item.y2 + dy, ...(item.points ? { points: item.points.map((point) => ({ x: point.x + dx, y: point.y + dy })) } : {}) } : item), revision: document.revision + 1 });
  };

  const resizeGraphic = (id: string, x1: number, y1: number, x2: number, y2: number) => {
    const graphic = document.graphics?.find((item) => item.id === id);
    if (!graphic) return;
    const next = setSchematicGraphicBounds(graphic, { x1, y1, x2, y2 }, drawingGrid.units === "mm" ? 0.1 : 4);
    if (!next) { setNotice("Enter finite geometry with a valid span for the current drawing units."); return; }
    updateDocument({ ...document, graphics: (document.graphics ?? []).map((item) => item.id === id ? next : item), revision: document.revision + 1 });
  };

  const moveGraphicVertex = (id: string, index: number, x: number, y: number) => {
    const graphic = document.graphics?.find((item) => item.id === id);
    if (!graphic?.points || (graphic.kind !== "polyline" && graphic.kind !== "polygon")) return;
    const points = moveGraphicPathVertex(graphic.points, graphic.kind, index, x, y, snapSpacing); if (!points) return;
    const next = setSchematicGraphicProfile(graphic, points);
    if (next === graphic) return;
    updateDocument({ ...document, graphics: (document.graphics ?? []).map((item) => item.id === id ? next : item), revision: document.revision + 1 });
  };

  const insertGraphicVertex = (id: string, x: number, y: number) => {
    const graphic = document.graphics?.find((item) => item.id === id);
    if (!graphic?.points || (graphic.kind !== "polyline" && graphic.kind !== "polygon")) return;
    const updated = insertGraphicPathVertex(graphic.points, graphic.kind, x, y, 28, snapSpacing); if (!updated) return;
    const next = setSchematicGraphicProfile(graphic, updated);
    updateDocument({ ...document, graphics: (document.graphics ?? []).map((item) => item.id === id ? next : item), revision: document.revision + 1 });
  };

  const deleteGraphicVertex = (id: string, index: number) => {
    const graphic = document.graphics?.find((item) => item.id === id);
    if (!graphic?.points || (graphic.kind !== "polyline" && graphic.kind !== "polygon")) return;
    const minimum = graphic.kind === "polygon" ? 3 : 2;
    if (graphic.points.length <= minimum) { setNotice(`${graphic.kind} requires at least ${minimum} vertices.`); return; }
    const points = deleteGraphicPathVertex(graphic.points, graphic.kind, index);
    if (!points) { setNotice("That vertex cannot be removed because it would collapse the polygon."); return; }
    const next = setSchematicGraphicProfile(graphic, points);
    if (next === graphic) return;
    updateDocument({ ...document, graphics: (document.graphics ?? []).map((item) => item.id === id ? next : item), revision: document.revision + 1 });
  };

  const removeSelectedGraphic = () => {
    if (!selectedGraphic) return;
    updateDocument({ ...document, graphics: (document.graphics ?? []).filter((item) => item.id !== selectedGraphic.id), revision: document.revision + 1 });
    setSelectedGraphicId(""); setSelectedGraphicIds([]);
    setNotice(`${selectedGraphic.name} removed. Use Undo to restore it.`);
  };

  const duplicateSelectedGraphic = () => {
    if (!selectedGraphic || isReferenceSheet) return;
    const copy = duplicateSchematicGraphic(selectedGraphic, `graphic-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
    updateDocument({ ...document, graphics: [...(document.graphics ?? []), copy], revision: document.revision + 1 });
    selectGraphic(copy.id);
    setNotice(`${copy.name} created. It is drafting geometry and does not create an electrical connection.`);
  };

  const updateGraphicStackOrder = (ids: string[], order: GraphicStackOrder) => {
    const current = document.graphics ?? [];
    const graphics = reorderSchematicGraphic(current, ids, order);
    if (graphics === current) return;
    updateDocument({ ...document, graphics, revision: document.revision + 1 });
  };

  const activateGraphicTool = (kind: SchematicGraphicKind | "freehand") => {
    setPlacementDefinitionId("");
    const next = graphicMode === kind ? null : kind;
    setGraphicMode(next);
    setWireMode(false); setWireStart(null); setAnnotationMode(false);
    setComponentSelection(""); setSelectedWireId(""); setSelectedAnnotationId(""); setSelectedGraphicId(""); setSelectedGraphicIds([]);
    setNotice(next ? kind === "polyline" || kind === "polygon" ? `Click to add ${kind} vertices; double-click or press Enter to finish. Escape cancels.` : kind === "freehand" ? "Drag on the blank sheet to sketch an editable path. Drafting geometry does not connect terminals." : `Click and drag on the blank sheet to draw a ${kind}. Drafting geometry does not connect terminals.` : "Drawing tool closed.");
  };

  const runAction = (action: DolAction) => {
    if (!isReferenceSheet) {
      setNotice("DOL simulation controls are available on the Power & Control Circuit sheet.");
      return;
    }
    setSimulation((state) => transitionDol(state, action));
    if (action === "reset") setIsRunning(false);
  };

  const startSimulation = () => {
    if (!isReferenceProject && !runtimeDocument) setRuntimeDocument(resetCircuitClock(createProjectRuntimeDocument(project), catalogById));
    setIsRunning(true);
  };

  const pauseSimulation = () => setIsRunning(false);

  const stopSimulation = () => {
    setIsRunning(false);
    if (isReferenceSheet) runAction("reset");
    else setRuntimeDocument(resetCircuitClock(createProjectRuntimeDocument(project), catalogById));
  };

  const openManualSave = (preferred:SaveDestination|""="") => {
    const user=authUser&&workspace.owner===authUser.id?authUser:null;
    if(!user&&guestState!=="active"&&guestState!=="expired"){setAuthOpen(true);return;}
    let snapshot=project;const expiredGuest=!user&&guestState==="expired";
    if(expiredGuest){const draft=workspace.readDraft();if(!draft){setAuthMessage(({en:"No guest draft is available to export.",de:"Kein Gastentwurf zum Exportieren vorhanden.",yo:"Kò sí àkọ́pamọ́ àlejò láti gbé jáde.",pcm:"No guest draft dey to export."})[locale]);return;}try{snapshot=parseProjectJson(draft);}catch{setAuthMessage("The guest draft could not be read.");return;}}
    setManualSave({snapshot:structuredClone(snapshot),reference:project,valid:captureAuthority(),preferred:user?preferred:"file",owner:user,expiredGuest});
  };
  const saveLocally=()=>openManualSave();
  const saveToCloud=async()=>openManualSave("cloud");

  const loadFromCloud = async () => {
    const isCurrent=captureAuthority();
    if (!authUser) {
      setAuthOpen(true);
      setAuthMessage("Sign in before loading a cloud project.");
      return;
    }
    try {
      const authority=await verifiedAccount();
      if(!isCurrent()||!authority||authority.user.id!==authUser.id||authority.authority.sessionEpoch!==activeAuthority.current?.sessionEpoch)return;
      const saved = await loadLatestCloudProject(authUser.id,isCurrent,authority.authority.accessToken);
      if (!isCurrent() || activeAuthUserId.current !== authUser.id) { setNotice("Cloud load ignored because the active account changed."); return; }
      if (!saved) {
        setNotice("No cloud project is available for this account.");
        return;
      }
      const restored = parseProjectJson(JSON.stringify(saved.document));
      const firstSheet = restored.sheets[0];
      setProject(restored);
      setHistory({ undo: [], redo: [] });
      setActiveSheetId(firstSheet.id);
      setComponentSelection(firstSheet.document.components[0]?.id ?? "");
      setSelectedWireId("");
      setWireMode(false);
      setWireStart(null);
      const selection = { userId: authUser.id, projectId: saved.id };
      setCloudSelection(selection);
      try { rememberCloudProjectSelection(window.localStorage, selection); } catch { /* The current session still retains its selection. */ }
      setDirty(false);
      setBotEditsUnsaved(false);
      setLastSaveConfirmed(true);setNotice(`${restored.name} loaded from the authenticated cloud account.`);
    } catch (error) {
      if(!isCurrent())return;
      setNotice(`Cloud load failed: ${error instanceof Error ? error.message : "unknown error"}`);
    }
  };

  const authenticate = async (mode: typeof authMode) => {
    if(authSubmitting.current)return;authSubmitting.current=true;
    const request=++authRequestVersion.current;
    setAuthBusy(true);
    try {
      if (!codeSent) {
        workspace.cancelTransfer();guestConsent.current=null;
        if(mode==="sign-in"&&offerGuestDraft&&workspace.owner===null){const snapshot=guestState==="expired"?workspace.readDraft():JSON.stringify(encodeProject(latestProject.current));if(snapshot)guestConsent.current=workspace.beginGuestTransfer(snapshot);}
        const result = await accountRequest({step: "begin", mode, email: authEmail, password: authPassword});
        if (result.step !== "verify") throw new Error("Could not request an email code.");
        if(request!==authRequestVersion.current)return;
        setAuthMode(mode);
        setCodeSent(true);
        setAuthMessage(a.codeSent);
        return;
      }
      const result = await accountRequest({step: "verify", code: emailCode});
      if(request!==authRequestVersion.current)return;
      if (result.step === "signed-in" && result.session) {
        installingSession.current=result.session;
        const {error} = await supabaseClient().auth.setSession(result.session);
        installingSession.current=null;
        if(request!==authRequestVersion.current)return;
        if (error) throw error;
        const verified = await verifiedAccount();const user=verified?.user;
        if(request!==authRequestVersion.current)return;
        if (!user) throw new Error("Could not verify your ElectroCAD session.");
        if(!verified||!restoration.authorizeInteractive(user.id)||!activateVerifiedUser(user,verified.authority,guestConsent.current))throw new Error(a.browserUnavailable);
        const hasTransfer=guestConsent.current!==null,transferCurrent=workspace.capture();guestConsent.current=null;setOfferGuestDraft(false);
        if(hasTransfer&&window.confirm(a.guestConfirm+"\n"+(user.email??""))&&transferCurrent()){const draft=workspace.confirmGuestTransfer();if(draft){const imported=parseProjectJson(draft);latestProject.current=imported;setProject(imported);setHistory({undo:[],redo:[]});setActiveSheetId(imported.sheets[0].id);setDirty(true);setLastSaveConfirmed(false);setNotice(a.importedGuest);}}
        workspace.cancelTransfer();
        void supabaseClient().auth.startAutoRefresh();
        setAuthMessage(a.signedIn);
      } else if (result.step === "registered") {
        setAuthMessage(a.registered);
      } else if (result.step === "password-reset") {
        setAuthMessage(a.reset);
      } else throw new Error("Could not verify the email code.");
      setCodeSent(false);
      setAuthMode("sign-in");
    } catch (error) {
      if(request!==authRequestVersion.current)return;workspace.cancelTransfer();guestConsent.current=null;setOfferGuestDraft(false);
      setAuthMessage(error instanceof Error ? error.message : a.error);
    } finally {
      installingSession.current=null;authSubmitting.current=false;
      if(request===authRequestVersion.current){setAuthPassword("");setEmailCode("");setAuthBusy(false);}
    }
  };

  const loadLocalSave = async(recovery=false) => {
    if(!authUser||workspace.owner!==authUser.id){setAuthOpen(true);return;}
    const valid=captureAuthority();try{const entries=recovery?workspace.drafts():await ownedProjectStore(authUser.id,valid).all();if(valid())setOwnedProjects({recovery,valid,entries});}catch{if(valid())setNotice("Browser projects could not be read. Your current project is preserved.");}
  };
  const openOwnedProject = async(id:string) => {
    const choice=ownedProjects,user=authUser;if(!choice||!choice.valid()||!user)return;
    let source:string|null;try{const record=choice.recovery?null:await ownedProjectStore(user.id,choice.valid).get(id);source=choice.recovery?workspace.readDraft(id):record?JSON.stringify(encodeProject(record)):null;}catch{if(choice.valid())setNotice("This browser record could not be read.");return;}if(!source||!choice.valid())return;
    if((dirty||botEditsUnsaved)&&!window.confirm("Replace the current workspace? Unsaved recovery remains in your account’s browser namespace."))return;
    if(!choice.valid())return;
    try{const restored=parseProjectJson(source);latestProject.current=restored;setProject(restored);setHistory({undo:[],redo:[]});setActiveSheetId(restored.sheets[0].id);setComponentSelection("");setSelectedWireId("");setWireMode(false);setWireStart(null);setCloudSelection(null);setDirty(choice.recovery);setLastSaveConfirmed(!choice.recovery);setOwnedProjects(null);setNotice(restored.name);}catch{setNotice("This owned record could not be read. Its bytes remain preserved.");}
  };

  const exportProject = () => openManualSave("file");
  useEffect(()=>{const saveKey=(event:KeyboardEvent)=>{if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==="s"){event.preventDefault();if(!manualSave&&!authOpen&&!locked)openManualSave();}};window.addEventListener("keydown",saveKey);return()=>window.removeEventListener("keydown",saveKey);},[project,authUser,guestState,manualSave,authOpen,locked]);

  const exportCustomComponent = () => {
    if (!selectedComponent || !isUserSymbolDefinition(selectedComponent.definitionId)) return;
    const text = JSON.stringify(encodeCustomComponent(selectedComponent), null, 2);
    downloadBlob(new Blob([text], { type: "application/json" }), selectedComponent.reference + ".electrocad-component.json");
    setNotice(selectedComponent.reference + " exported as a reusable component.");
  };

  const saveCustomComponentToBank = (source: ComponentInstance): boolean => {
    const encoded = JSON.stringify(encodeCustomComponent(source));
    const existing = customComponents.find(component => JSON.stringify(encodeCustomComponent(component)) === encoded);
    if (existing) { setSelectedDefinitionId(existing.id); return true; }
    const saved = { ...parseCustomComponentJson(encoded), id: "saved-component-" + crypto.randomUUID() };
    const next = [...customComponents, saved];
    try {
      window.localStorage.setItem(workspace.key("components"), JSON.stringify(next.map(component => ({ id: component.id, file: encodeCustomComponent(component) }))));
    } catch { return false; }
    setCustomComponents(next);
    setSelectedDefinitionId(saved.id);
    return true;
  };

  const importCustomComponent = async (event: ChangeEvent<HTMLInputElement>) => {
    const isCurrent=captureAuthority();
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file || isReferenceSheet) return;
    try {
      const source = parseCustomComponentJson(await file.text());
      if(!isCurrent())return;
      if (latestProject.current !== project || latestActiveSheetId.current !== activeSheetId || accessLocked.current) {
        setNotice("The editor changed while reading the file. Import the component again on the target sheet.");
        return;
      }
      const definition = catalogById.get(source.definitionId)!;
      const id = "imported-component-" + crypto.randomUUID();
      const instance = { ...source, id, reference: nextComponentReference(document.components, definition.referencePrefix) };
      const view = freeView && unobstructedDrawingBounds(freeView, currentZoom);
      const position = findOpenPlacement(document.components, placementLayout(document), instance.definitionId, view, instance);
      if (!position) { setNotice("No clear placement for this component. Pan to an open area and import again."); return; }
      if (!updateDocument({ ...document, components: [...document.components, { ...instance, ...position }], revision: document.revision + 1 })) return;
      selectComponent(id);
      const added = saveCustomComponentToBank(source);
      setNotice(instance.reference + (added ? " imported and saved in My Components." : " imported. The browser could not save it to My Components."));
    } catch (error) {
      if(!isCurrent())return;setNotice("Component import rejected: " + (error instanceof Error ? error.message : "Unable to read component."));
    }
  };

  const downloadBlob = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const anchor = window.document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const captureSchematicSvg = (scope: "drawing" | "frame" = "drawing") => {
    const drawing = window.document.querySelector("svg.schematic");
    if (!(drawing instanceof SVGSVGElement)) {
      setNotice("No schematic drawing is available for export.");
      return null;
    }
    const { svg, clipsContent } = snapshotSchematicSvg(drawing, scope, isReferenceSheet ? undefined : document.printLayout, !isReferenceSheet && drawingGrid.units === "mm");
    if (scope === "frame" && clipsContent && !window.confirm("The print frame clips part of this drawing. Export the frame anyway?")) return null;
    return {
      markup: prepareStandaloneSchematicSvg(new XMLSerializer().serializeToString(svg)),
      width: parseFloat(svg.getAttribute("width") ?? "0"), height: parseFloat(svg.getAttribute("height") ?? "0"),
    };
  };

  const exportMetricProfiles = () => {
    if (!metricProfiles.length) return;
    const dxf = exportMetricProfileDxf(metricProfiles);
    downloadBlob(new Blob([dxf], { type: "application/dxf" }), "adigun-electro-cad-profiles.dxf");
  };

  const exportSchematicSvg = (scope: "drawing" | "frame" = "drawing") => {
    try {
      const image = captureSchematicSvg(scope);
      if (!image) return;
      const { markup } = image;
      downloadBlob(new Blob([markup], { type: "image/svg+xml;charset=utf-8" }), "adigun-electro-cad-schematic.svg");
      setNotice("Standalone schematic SVG exported.");
    } catch {
      setNotice("Schematic SVG export could not be completed.");
    }
  };

  const exportSchematicPng = () => {
    const isCurrent=captureAuthority();
    try {
      const capture = captureSchematicSvg();
      if (!capture) return;
      const { markup, width, height } = capture;
      const sourceUrl = URL.createObjectURL(new Blob([markup], { type: "image/svg+xml;charset=utf-8" }));
      const image = new Image();
      image.onload = () => {
        if(!isCurrent()){URL.revokeObjectURL(sourceUrl);return;}
        const canvas = window.document.createElement("canvas");
        const scale = Math.min(1, 4096 / Math.max(width, height));
        canvas.width = Math.max(1, Math.ceil(width * scale));
        canvas.height = Math.max(1, Math.ceil(height * scale));
        const context = canvas.getContext("2d");
        if (!context) {
          URL.revokeObjectURL(sourceUrl);
          setNotice("PNG export is unavailable in this browser.");
          return;
        }
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((blob) => {
          URL.revokeObjectURL(sourceUrl);
          if(!isCurrent())return;
          if (!blob) {
            setNotice("PNG export could not be completed.");
            return;
          }
          downloadBlob(blob, "adigun-electro-cad-schematic.png");
          setNotice("Schematic PNG exported.");
        }, "image/png");
      };
      image.onerror = () => {
        URL.revokeObjectURL(sourceUrl);if(!isCurrent())return;
        setNotice("PNG export could not render the schematic.");
      };
      image.src = sourceUrl;
    } catch {
      if(isCurrent())setNotice("Schematic PNG export could not be completed.");
    }
  };

  const openSchematicPrint = (markup: string) => {
    const isCurrent=captureAuthority();
    const frame = window.document.createElement("iframe");
    frame.dataset.electroOwnedPrint="true";frame.title = "Schematic print document";
    frame.setAttribute("sandbox", "allow-same-origin allow-modals");
    frame.style.cssText = "position:fixed; left:0; top:0; width:1px; height:1px; border:0; opacity:0; pointer-events:none";
    frame.addEventListener("load", () => {
      if(!isCurrent()){frame.remove();return;}
      const view = frame.contentWindow;
      if (!view) { frame.remove(); setNotice("The schematic print document could not be opened."); return; }
      view.addEventListener("afterprint", () => frame.remove(), { once: true });
      view.focus();
      view.print();
    }, { once: true });
    frame.srcdoc = markup;
    window.document.body.append(frame);
    setNotice("Print the frame or choose Save as PDF at actual size in the browser dialog.");
  };

  const printSchematic = () => {
    try {
      const layout = isReferenceSheet ? undefined : document.printLayout;
      const naturalScale = !isReferenceSheet && drawingGrid.units === "mm" && !layout;
      const capture = captureSchematicSvg(naturalScale ? "drawing" : "frame");
      if (capture) {
        const physicalSize = naturalScale ? { width: capture.width, height: capture.height } : undefined;
        openSchematicPrint(schematicPrintHtml(capture.markup, layout, physicalSize));
      }
    } catch {
      setNotice("The schematic could not be prepared for printing.");
    }
  };

  const printWorkbook = () => {
    const host = window.document.createElement("div");
    host.style.cssText = "position:fixed; width:1100px; height:780px; visibility:hidden; pointer-events:none";
    window.document.body.append(host);
    const root = createRoot(host);
    try {
      const clipped: string[] = [];
      const pages = sheets.map((sheet) => {
        flushSync(() => root.render(<Schematic key={sheet.id} document={sheet.document} selectedComponentId="" selectedWireId="" simulation={initialDolState()} wireMode={false} wireStart={null} onSelect={() => {}} onWireSelect={() => {}} onTerminalSelect={() => {}} showGrid={false} continuations={continuations} projectSheets={sheets} activeSheetId={sheet.id} />));
        const drawing = host.querySelector("svg.schematic");
        if (!(drawing instanceof SVGSVGElement)) throw new Error("Missing sheet drawing");
        const layout = sheet.kind === "reference-dol" ? undefined : sheet.document.printLayout;
        const naturalScale = sheet.kind === "free-schematic" && sheet.document.drawingGrid?.units === "mm" && !layout;
        const { svg, clipsContent } = snapshotSchematicSvg(drawing, naturalScale ? "drawing" : "frame", layout, naturalScale);
        if (!naturalScale && clipsContent) clipped.push(sheet.name);
        const physicalSize = naturalScale ? { width: svg.viewBox.baseVal.width, height: svg.viewBox.baseVal.height } : undefined;
        return { layout, physicalSize, svg: prepareStandaloneSchematicSvg(new XMLSerializer().serializeToString(svg)) };
      });
      if (clipped.length && !window.confirm(`The print frame clips drawing content on ${clipped.join(", ")}. Print the project frames anyway?`)) return;
      openSchematicPrint(workbookPrintHtml(pages));
    } catch {
      setNotice("The project could not be prepared for printing.");
    } finally {
      root.unmount();
      host.remove();
    }
  };

  const importProject = async (event: ChangeEvent<HTMLInputElement>) => {
    const isCurrent=captureAuthority();
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    try {
      let imported = parseProjectJson(await file.text());if(!isCurrent()||accessLocked.current)return;
      if(authUser&&await ownedProjectStore(authUser.id,isCurrent).get(imported.id))imported=newProjectInstance(imported);
      if(!isCurrent())return;
      const hasOverlap = imported.sheets.some(({ document }) => componentClearanceWarnings(document).length > 0);
      const guidance = hasOverlap ? "Component clearance overlaps found. See Reports → Entire project." : "Save to keep this project copy.";
      loadProjectIntoEditor(imported, `${imported.name} imported locally. ${guidance}`,false);
    } catch (error) {
      if(!isCurrent())return;setNotice(`Import rejected: ${error instanceof Error ? error.message : "Unable to read project."}`);
    }
  };

  const loadProjectIntoEditor = (source: ElectricalProject, noticeText: string, newInstance=true) => {
    const starter=newInstance?newProjectInstance(source):source;
    setCloudSelection(null);setLastSaveConfirmed(false);
    recordEdit(starter);
    const firstSheet = starter.sheets[0];
    setActiveSheetId(firstSheet.id);
    setComponentSelection(firstSheet.document.components[0]?.id ?? "");
    setSelectedWireId("");
    setSelectedContinuationId("");
    setSelectedAnnotationId("");
    setSelectedGraphicId("");
    setSelectedGraphicIds([]);
    setAnnotationMode(false);
    setGraphicMode(null);
    setWireRouteEditId("");
    setWireMode(false);
    setWireStart(null);
    setWireBranchStart(null);
    setReconnectingWireId("");
    setCrossSheetContinuationMode(false);
    setCrossSheetContinuationStart(null);
    setCrossSheetContinuationExtendId("");
    setRuntimeDocument(null);
    setIsRunning(false);
    setRightDockView("properties");
    setDirty(true);
    setSimulation(initialDolState());
    setNotice(noticeText);
  };

  const openEngineeringDrawing = async (id: EngineeringDrawingId) => {
    const isCurrent=captureAuthority();
    try {
      const response = await fetch(`${import.meta.env.BASE_URL}examples/${id}.json`);
      if (!response.ok) throw new Error(`Drawing unavailable (HTTP ${response.status}).`);
      const drawing = parseProjectJson(await response.text());if(!isCurrent()||accessLocked.current)return;
      if (!window.confirm(`Open ${drawing.name} and replace the current project? Save or export the current project first if you need to keep it.`)) return;
      loadProjectIntoEditor(drawing, `${drawing.name} opened. Undo restores the previous project.`);
      closeProjectsMenu();
    } catch (error) {
      if(isCurrent())setNotice(error instanceof Error ? error.message : "Unable to open the engineering drawing.");
    }
  };

  const restoreDol = () => loadProjectIntoEditor(createMotorStarterWorkbook(), "Nine-motor feeder workbook restored with all ten sheets.");

  const openFeederWorkbook = () => {
    if (!window.confirm("Open the 10-sheet motor feeder example and replace the current project? Save or export the current project first if you need to keep it.")) return;
    restoreDol();
    closeProjectsMenu();
  };

  const openFourSheetDolWorkbook = () => {
    if (!window.confirm("Open the 4-sheet DOL starter example and replace the current project? Save or export the current project first if you need to keep it.")) return;
    loadProjectIntoEditor(createFourSheetDolWorkbook(), "Four-sheet sourced DOL starter opened with labeled cross-sheet wires.");
    closeProjectsMenu();
  };

  const openFourSheetStarDeltaWorkbook = () => {
    if (!window.confirm("Open the 4-sheet star–delta starter and replace the current project? Save or export the current project first if you need to keep it.")) return;
    loadProjectIntoEditor(createFourSheetStarDeltaWorkbook(), "Four-sheet sourced star–delta starter opened with actual terminal grid references.");
    closeProjectsMenu();
  };

  const openFourSheetReversingWorkbook = () => {
    if (!window.confirm("Open the 4-sheet forward/reverse starter and replace the current project? Save or export the current project first if you need to keep it.")) return;
    loadProjectIntoEditor(createFourSheetReversingWorkbook(), "Four-sheet sourced reversing starter opened with labeled terminal grid references.");
    closeProjectsMenu();
  };

  const openFourSheetTwoMotorWorkbook = () => {
    if (!window.confirm("Open the 4-sheet two-motor sequence and replace the current project? Save or export the current project first if you need to keep it.")) return;
    loadProjectIntoEditor(createFourSheetTwoMotorWorkbook(), "Four-sheet, two-motor sequential starter opened with real terminal continuations.");
    closeProjectsMenu();
  };

  const openFourSheetAnalogLevelWorkbook = () => {
    if (!window.confirm("Open the 4-sheet analog level control example and replace the current project? Save or export the current project first if you need to keep it.")) return;
    loadProjectIntoEditor(createFourSheetAnalogLevelWorkbook(), "Four-sheet 4–20 mA level control opened with labeled signal continuations.");
    closeProjectsMenu();
  };

  const openFourSheetPneumaticWorkbook = () => {
    if (!window.confirm("Open the 4-sheet double-acting cylinder example and replace the current project? Save or export the current project first if you need to keep it.")) return;
    loadProjectIntoEditor(createFourSheetPneumaticWorkbook(), "Four-sheet double-acting cylinder control opened with labeled command and feedback continuations.");
    closeProjectsMenu();
  };
  const openFourSheetVfdFeederWorkbook = () => {
    if (!window.confirm("Open the 4-sheet VFD feeder example and replace the current project? Save or export the current project first if you need to keep it.")) return;
    loadProjectIntoEditor(createFourSheetVfdFeederWorkbook(), "Four-sheet VFD feeder opened with phase and protective-earth continuations.");
    closeProjectsMenu();
  };


  const openThreeSheetPlcSensorWorkbook = () => {
    if (!window.confirm("Open the 3-sheet PLC sensor and solenoid example and replace the current project? Save or export the current project first if you need to keep it.")) return;
    loadProjectIntoEditor(createThreeSheetPlcSensorWorkbook(), "Three-sheet PLC sensor, scan and solenoid workbook opened with labeled terminal continuations.");
    closeProjectsMenu();
  };

  const undo = () => {
    const result = undoProject(history, project);
    if (!result.project) return;
    setHistory(result.history);
    setProject(result.project);
    const restoredSheet = result.project.sheets.find((sheet) => sheet.id === activeSheetId) ?? result.project.sheets[0];
    setActiveSheetId(restoredSheet.id);
    setComponentSelection(restoredSheet.document.components[0]?.id ?? "");
    setSelectedWireId("");
    setDirty(true);
    setNotice("Last project edit undone.");
  };

  const redo = () => {
    const result = redoProject(history, project);
    if (!result.project) return;
    setHistory(result.history);
    setProject(result.project);
    const restoredSheet = result.project.sheets.find((sheet) => sheet.id === activeSheetId) ?? result.project.sheets[0];
    setActiveSheetId(restoredSheet.id);
    setComponentSelection(restoredSheet.document.components[0]?.id ?? "");
    setSelectedWireId("");
    setDirty(true);
    setNotice("Last project edit redone.");
  };

  const insertCatalogComponentAt = (definitionId: string, x: number, y: number) => {
    const definition = libraryDefinitions.get(definitionId);
    if (!definition) return;
    const movableComponents = document.components.filter((component) => !(isReferenceSheet && fixedReferenceComponentIds.has(component.id)));
    const saved = customComponentsById.get(definitionId);
    if (saved && isReferenceSheet) { setNotice("Place custom components on a free sheet."); return; }
    const size = saved ? saved.size : !isReferenceSheet && drawingGrid.units !== "mm" ? initialSchematicSymbolSize(definition.id) : undefined;
    const idBase = `${definition.id.replaceAll(".", "-")}-${Date.now()}`;
    let id = idBase;
    let suffix = 2;
    while (document.components.some((component) => component.id === id)) id = `${idBase}-${suffix++}`;
    const instance: ComponentInstance = {
      ...saved,
      id,
      definitionId: saved?.definitionId ?? definition.id,
      reference: nextComponentReference(document.components, definition.referencePrefix),
      x,
      y,
      rotation: saved?.rotation ?? 0,
      ...(!saved && !isReferenceSheet && drawingGrid.units !== "mm" && { schematicLayout: defaultSchematicLayout(definition) }),
      ...(size !== undefined && size !== 1 ? { size } : {}),
      properties: { ...definition.propertiesSchema },
    };
    if (!canPlaceComponent([...movableComponents, instance], instance.id, x, y, undefined, undefined, placementLayout(document))) {
      setNotice(`There is not enough clear space at that position for ${definition.name}. Drop it in another open area.`);
      return;
    }
    updateDocument({ ...document, components: [...document.components, instance], revision: document.revision + 1 });
    setSelectedDefinitionId(definition.id);
    setPlacementDefinitionId("");
    selectComponent(instance.id);
    setNotice(`${definition.name} placed as ${instance.reference}.`);
  };

  const addSelectedComponent = () => {
    const movableComponents = document.components.filter((component) => !(isReferenceSheet && fixedReferenceComponentIds.has(component.id)));
    const placementView = freeView && unobstructedDrawingBounds(freeView, currentZoom);
    const saved = customComponentsById.get(selectedDefinition.id);
    if (saved && isReferenceSheet) { setNotice("Place custom components on a free sheet."); return; }
    const size = saved ? saved.size : !isReferenceSheet && drawingGrid.units !== "mm" ? initialSchematicSymbolSize(selectedDefinition.id) : undefined;
    const schematicLayout = !isReferenceSheet && drawingGrid.units !== "mm" ? defaultSchematicLayout(selectedDefinition) : undefined;
    const candidate = saved ?? (schematicLayout ? {
      id: "", reference: "", definitionId: selectedDefinition.id, x: 0, y: 0, rotation: 0 as const,
      properties: selectedDefinition.propertiesSchema, schematicLayout,
    } : undefined);
    const placement = findOpenPlacement(movableComponents, placementLayout(document), saved?.definitionId ?? selectedDefinition.id, placementView, candidate, size);
    if (!placement) {
      if (!isReferenceSheet) {
        activateSelectTool();
        setPlacementDefinitionId(selectedDefinition.id);
        setNotice("No clear quick-insert position is visible. Pan or zoom, then click a clear position to place the component.");
      } else setNotice("No clear quick-insert position remains on the reference sheet.");
      return;
    }
    insertCatalogComponentAt(selectedDefinition.id, placement.x, placement.y);
  };

  const tryAddFreeSheet = (source: ElectricalProject) => {
    if (source.sheets.length >= MAX_PROJECT_SHEETS) { setNotice(`This project has reached its ${MAX_PROJECT_SHEETS}-sheet limit. Create a new project to add more sheets.`); return null; }
    return addFreeSchematicSheet(source);
  };

  const addSheet = () => {
    const next = tryAddFreeSheet(project);
    if (!next) return;
    const sheet = next.sheets.at(-1)!;
    recordEdit(next);
    setActiveSheetId(sheet.id);
    setComponentSelection("");
    setSelectedWireId("");
    setSelectedAnnotationId(""); setSelectedGraphicId(""); setSelectedGraphicIds([]); setAnnotationMode(false); setGraphicMode(null);
    setWireMode(false);
    setWireStart(null);
    setDirty(true);
    setNotice(`${sheet.name} added. Insert a catalog component to begin the schematic.`);
  };

  const moveSheetTab = (sourceSheetId: string, targetSheetId: string) => {
    const next = reorderProjectSheet(project, sourceSheetId, targetSheetId);
    if (next === project) return;
    recordEdit(next);
    setDraggedSheetId("");
    setNotice("Sheet order changed. Cross-sheet labels keep their original source references.");
  };

  const removeSheetTab = (sheetId: string) => {
    const sheetIndex = project.sheets.findIndex((sheet) => sheet.id === sheetId);
    const sheet = project.sheets[sheetIndex];
    if (!sheet) return;
    const result = removeProjectSheet(project, sheetId);
    if (!result.removed) {
      setNotice("A project must keep at least one sheet.");
      return;
    }
    recordEdit(result.project);
    if (activeSheetId === sheetId) {
      const nextActive = result.project.sheets[Math.min(sheetIndex, result.project.sheets.length - 1)];
      setActiveSheetId(nextActive.id);
      setComponentSelection(nextActive.document.components[0]?.id ?? "");
      setSelectedWireId("");
      setSelectedAnnotationId("");
      setSelectedGraphicId("");
      setSelectedGraphicIds([]);
      setWireMode(false);
      setWireStart(null);
      setWireBranchStart(null);
      setCrossSheetContinuationMode(false);
      setCrossSheetContinuationStart(null);
      setCrossSheetContinuationExtendId("");
      setRuntimeDocument(null);
    }
    if (selectedContinuationId && !result.project.continuations?.some((item) => item.id === selectedContinuationId)) setSelectedContinuationId("");
    setNotice(`${sheet.name} removed. ${result.removedContinuations ? `${result.removedContinuations} affected continuation(s) removed` : "Cross-sheet links preserved"}; Undo restores the sheet.`);
  };

  const selectSheet = (sheetId: string) => {
    const sheet = project.sheets.find((item) => item.id === sheetId);
    if (!sheet) return;
    setPlacementDefinitionId("");
    setActiveSheetId(sheetId);
    setComponentSelection(sheet.document.components[0]?.id ?? "");
    setSelectedWireId("");
    setWireRouteEditId("");
    setSelectedAnnotationId(""); setSelectedGraphicId(""); setSelectedGraphicIds([]); setAnnotationMode(false); setGraphicMode(null);
    setWireMode(crossSheetContinuationMode);
    setWireStart(null);
    setWireBranchStart(null);
    setReconnectingWireId("");
    setNotice(crossSheetContinuationMode && crossSheetContinuationStart ? `${sheet.name} selected. Choose a compatible destination terminal.` : `${sheet.name} selected.`);
  };

  const loadTemplate = () => {
    let targetProject = project;
    let targetSheetId = activeSheet.id;
    if (isReferenceSheet) {
      const extended = tryAddFreeSheet(project);
      if (!extended) return;
      targetProject = extended;
      targetSheetId = targetProject.sheets.at(-1)!.id;
    }
    const next = loadTemplateIntoSheet(targetProject, targetSheetId, selectedTemplate);
    const loadedSheet = next.sheets.find((sheet) => sheet.id === targetSheetId)!;
    recordEdit(next);
    setActiveSheetId(targetSheetId);
    setComponentSelection(loadedSheet.document.components[0]?.id ?? "");
    setRightDockView("properties");
    setSelectedWireId("");
    setSelectedContinuationId("");
    setCrossSheetContinuationMode(false);
    setCrossSheetContinuationStart(null);
    setCrossSheetContinuationExtendId("");
    setWireMode(false);
    setWireStart(null);
    setDirty(true);
    const removedLinks = (targetProject.continuations?.length ?? 0) - (next.continuations?.length ?? 0);
    setNotice(removedLinks
      ? `${selectedTemplate.name} loaded. Removed ${removedLinks} cross-sheet net(s) connected to the replaced sheet. Undo restores the original sheet and links.`
      : `${selectedTemplate.name} loaded with its recorded test sequence and executable component abstractions.`);
    closeProjectsMenu();
  };

  const exportReport = (section: ReportSection, scope: "sheet" | "project") => {
    const selectedReport = scope === "project" ? projectReport : report;
    const simulation = section === "simulation" ? simulationReportFor(scope) : undefined;
    const blob = new Blob([reportCsv({ ...selectedReport, simulation }, section)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = window.document.createElement("a");
    anchor.href = url;
    anchor.download = `adigun-electro-cad-${scope}-${section}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
    const name = { bom: "BOM", wires: "wire list", terminals: "terminal list", cables: "cable schedule", cutouts: "panel cutout schedule", validation: "electrical validation", simulation: "simulation results" }[section];
    setNotice(`${scope === "project" ? "Project" : "Active-sheet"} ${name} CSV exported.`);
  };

  const simulationReportFor = (scope: "sheet" | "project") => simulationResultsTable(circuitModelRuns, sheets,
    isRunning ? "running" : runtimeDocument ? "paused" : "stopped", scope === "sheet" ? activeSheet.id : undefined);

  const toggleWireMode = () => {
    setPlacementDefinitionId("");
    const next = !wireMode;
    setWireMode(next);
    setWireRouteEditId("");
    setWireStart(null);
    setWireBranchStart(null);
    setCrossSheetContinuationMode(false);
    setCrossSheetContinuationStart(null);
    setCrossSheetContinuationExtendId("");
    setAnnotationMode(false); setGraphicMode(null); setSelectedGraphicId(""); setSelectedGraphicIds([]);
    setReconnectingWireId("");
    setNotice(next ? "Click the first terminal. Then click the destination for an automatic route, or click empty space to add bends." : "Wiring mode closed.");
  };

  const activateSelectTool = () => {
    setPlacementDefinitionId("");
    setWireMode(false);
    setWireStart(null);
    setWireBranchStart(null);
    setWireRouteEditId("");
    setReconnectingWireId("");
    setCrossSheetContinuationMode(false);
    setCrossSheetContinuationStart(null);
    setCrossSheetContinuationExtendId("");
    setAnnotationMode(false);
    setGraphicMode(null);
    setComponentContextMenu(null);
    setNotice("Select mode active. Click or drag components, wires, or drawing objects on the sheet.");
  };

  const beginCrossSheetContinuation = () => {
    setCrossSheetContinuationStart(null);
    setCrossSheetContinuationExtendId("");
    setCrossSheetContinuationMode(true);
    setWireMode(true);
    setWireStart(null);
    setWireBranchStart(null);
    setReconnectingWireId("");
    setAnnotationMode(false);
    setGraphicMode(null);
    setNotice("Choose the source terminal, select a different sheet, then choose its compatible destination terminal.");
  };

  const beginExtendSelectedContinuation = () => {
    if (!selectedContinuation) return;
    setCrossSheetContinuationStart(null);
    setCrossSheetContinuationExtendId(selectedContinuation.id);
    setCrossSheetContinuationMode(true);
    setWireMode(true);
    setWireStart(null);
    setWireBranchStart(null);
    setReconnectingWireId("");
    setAnnotationMode(false);
    setGraphicMode(null);
    setNotice(`Choose a compatible terminal on another sheet to extend ${selectedContinuation.label}; its original source reference will be kept.`);
  };

  const selectWireTerminal = (endpoint: TerminalEndpoint, continueBranch = false) => {
    if (!wireMode) {
      toggleWireMode();
      setWireStart(endpoint);
      setNotice("Wire start selected. Click another terminal to connect, or click the drawing to add bends.");
      return;
    }
    if (crossSheetContinuationMode) {
      const selected: ProjectTerminalReference = { sheetId: activeSheet.id, endpoint };
      if (crossSheetContinuationExtendId) {
        const destinationSheet = project.sheets.find((sheet) => sheet.id === selected.sheetId);
        const result = extendProjectContinuation(project, crossSheetContinuationExtendId, selected, destinationSheet ? terminalGridReference(destinationSheet.document, endpoint) : "A.1");
        if (!result.ok) { setNotice(result.reason); return; }
        recordEdit(result.project);
        setSelectedContinuationId(result.continuation.id);
        showSelectionProperties();
        setComponentSelection("");
        setCrossSheetContinuationStart(null);
        setCrossSheetContinuationExtendId("");
        setCrossSheetContinuationMode(false);
        setWireMode(false);
        setWireStart(null);
        const sourcePoint = result.continuation.points[0];
        const sourceSheetNumber = project.sheets.findIndex((sheet) => sheet.id === sourcePoint.sheetId) + 1;
        setNotice(`Continuation ${result.continuation.label} now reaches ${destinationSheet?.name ?? "the selected sheet"}; source remains S${sourceSheetNumber} · ${sourcePoint.gridReference}.`);
        return;
      }
      if (!crossSheetContinuationStart) {
        setCrossSheetContinuationStart(selected);
        setNotice("Source terminal selected. Switch to a different sheet and choose the destination terminal.");
        return;
      }
      const sourceSheet = project.sheets.find((sheet) => sheet.id === crossSheetContinuationStart.sheetId);
      const destinationSheet = project.sheets.find((sheet) => sheet.id === selected.sheetId);
      if (!sourceSheet || !destinationSheet) { setNotice("The selected project sheet is no longer available."); return; }
      const result = createProjectContinuation(
        project,
        crossSheetContinuationStart,
        selected,
        terminalGridReference(sourceSheet.document, crossSheetContinuationStart.endpoint),
        terminalGridReference(destinationSheet.document, endpoint),
      );
      if (!result.ok) { setNotice(result.reason); return; }
      recordEdit(result.project);
      setSelectedContinuationId(result.continuation.id);
      showSelectionProperties();
      setComponentSelection("");
      setCrossSheetContinuationStart(null);
      setCrossSheetContinuationMode(false);
      setWireMode(false);
      setWireStart(null);
      setNotice(`Project continuation ${result.continuation.label} created between ${sourceSheet.name} and ${destinationSheet.name}.`);
      return;
    }
    if (!wireStart) {
      setWireStart(endpoint);
      setWireBranchStart(null);
      setNotice("Wire start selected. Click another terminal to connect, or click the drawing to add bends.");
      return;
    }
    const reconnectingWire = reconnectingWireId ? document.wires.find((wire) => wire.id === reconnectingWireId) : undefined;
    if (reconnectingWireId && !reconnectingWire) {
      setNotice("The selected wire is no longer available for reconnection.");
      setWireStart(null);
      setReconnectingWireId("");
      return;
    }
    const routeBetweenTerminals = (source: TerminalEndpoint, target: TerminalEndpoint) => {
      const anchors = terminalAnchors(document);
      const from = anchors.find((anchor) => anchor.endpoint.componentId === source.componentId && anchor.endpoint.terminalId === source.terminalId);
      const to = anchors.find((anchor) => anchor.endpoint.componentId === target.componentId && anchor.endpoint.terminalId === target.terminalId);
      if (!from || !to) return null;
      const hidden = new Set(document.draftingLayers?.filter((layer) => layer.hidden).map(({ id }) => id));
      const obstacles = wireRouteObstacles(document.components.filter(({ layerId }) => !hidden.has(layerId ?? "")), drawingGrid.units === "mm");
      return newWireRoute(from, to, obstacles, alternateWireElbow, snapSpacing);
    };
    if (reconnectingWire) {
      const next = reconnectWire(document, reconnectingWire.id, endpoint, reconnectSide);
      const previousWires = new Set(document.wires);
      for (const wire of next.wires) {
        if (previousWires.has(wire)) continue;
        const signalIssue = connectionSignalIssue(next, catalogById, wire.from, wire.to);
        if (signalIssue) { setNotice(signalIssue); return; }
      }
      const issue = validateCircuit(next, catalogById).find((item) => item.severity === "error");
      if (issue) { setNotice(issue.message); return; }
      if (next !== document && !isReferenceSheet) {
        const replacement = next.wires.find(wire => wire.id === reconnectingWire.id);
        if (replacement && !replacement.branchOfWireId) {
          const route = routeBetweenTerminals(replacement.from, replacement.to);
          if (route) {
            replacement.autoRouteGrid = snapSpacing ?? undefined;
            replacement.points = replacement.autoRouteGrid === undefined ? route.storedPoints : [];
          }
        }
      }
      if (next !== document && !updateDocument(next)) return;
      setSelectedWireId(reconnectingWire.id);
      setNotice(`Wire ${reconnectingWire.netName ?? reconnectingWire.id} reconnected to the selected terminal.`);
    } else {
      const check = canConnectTerminals(document, catalogById, wireStart, endpoint);
      if (!check.ok) { setNotice(check.reason ?? "The selected terminals cannot be connected."); return; }
      const wire = createManualWire(document, wireStart, endpoint, wireBranchStart ? { wireId: wireBranchStart.wireId, source: wireBranchStart.source, position: wireBranchStart.position } : undefined);
      if (!wireBranchStart) wire.points = wireBends;
      if (!wireBranchStart && !isReferenceSheet && wireBends.length === 0) {
        const route = routeBetweenTerminals(wireStart, endpoint);
        if (route === null) {
          setNotice("No clear automatic route. Click the drawing to add bends, then choose the destination terminal again.");
          return;
        }
        if (!alternateWireElbow && snapSpacing !== null) wire.autoRouteGrid = snapSpacing;
        wire.points = wire.autoRouteGrid === undefined ? route.storedPoints : [];
      }
      if (!updateDocument({ ...document, wires: [...document.wires, wire], revision: document.revision + 1 })) return;
      setSelectedWireId(wire.id);
      setNotice(continueBranch ? `Wire ${wire.netName} added. The source remains selected; Shift-click another compatible target or click without Shift to finish branching.` : `Wire ${wire.netName} created between catalog terminals.`);
    }
    if (!continueBranch || reconnectingWire) setWireMode(false);
    setWireStart(continueBranch && !reconnectingWire ? wireStart : null);
    setWireBends([]);
    setWireBranchStart(continueBranch && !reconnectingWire ? wireBranchStart : null);
    setReconnectingWireId("");
  };

  const selectWireBranch = (wireId: string, source: WireBranchSource, position: number) => {
    if (!wireMode || reconnectingWireId || crossSheetContinuationMode || wireBranchStart) return;
    const wire = document.wires.find((item) => item.id === wireId);
    if (!wire || !Number.isFinite(position) || position <= 0 || position >= 1) return;
    const endpoint = source === "from" ? wire.from : wire.to;
    if (wireStart) {
      const check = canConnectTerminals(document, catalogById, endpoint, wireStart);
      const oppositeSource = source === "from" ? "to" : "from";
      const oppositeEndpoint = wire[oppositeSource];
      if (!check.ok && !canConnectTerminals(document, catalogById, oppositeEndpoint, wireStart).ok) {
        setNotice(check.reason ?? "This terminal cannot join the selected wire.");
        return;
      }
      const branch = createManualWire(document, check.ok ? endpoint : oppositeEndpoint, wireStart, {
        wireId, source: check.ok ? source : oppositeSource, position: check.ok ? position : 1 - position,
      });
      branch.points = wireBends;
      if (!updateDocument({ ...document, wires: [...document.wires, branch], revision: document.revision + 1 })) return;
      setSelectedWireId(branch.id);
      setWireMode(false);
      setWireStart(null);
      setWireBends([]);
      setNotice(`Junction created on ${wire.netName ?? wire.id}.`);
      return;
    }
    setWireStart(endpoint);
    setWireBranchStart({ wireId, source, position });
    setNotice(`Branch origin selected on ${wire.netName ?? wire.id}. Choose a compatible target terminal; Shift-click to add more branches here.`);
  };

  const renameSelectedWire = (netName: string) => {
    if (!selectedWire) return;
    const normalized = netName.trim();
    if (!normalized || normalized.length > 80) {
      setNotice("Wire net names must contain 1–80 readable characters.");
      return;
    }
    if (!updateDocument(renameWire(document, selectedWire.id, normalized))) return;
    setNotice(`Wire renamed to ${normalized}.`);
  };

  const updateSelectedWireColor = (draftingColor: string | undefined) => {
    if (!selectedWire) return;
    applyDraftingEdit(updateEntityDrafting(document, { kind: "wires", id: selectedWire.id }, { draftingColor }));
  };

  const draftingTarget: DraftingSelection | undefined = selectedContinuation ? undefined
    : selectedWire ? { kind: "wires", id: selectedWire.id }
    : selectedComponent && !(isReferenceSheet && fixedReferenceComponentIds.has(selectedComponent.id))
      ? { kind: "components", id: selectedComponent.id } : undefined;
  const draftingEntity = draftingTarget && (draftingTarget.kind === "wires" ? selectedWire : selectedComponent);
  const applyDraftingEdit = (result: ReturnType<typeof updateEntityDrafting>) => {
    if (!result.ok) { setNotice(result.reason); return false; }
    return result.document === document || updateDocument(result.document);
  };

  const toggleDraftingLayerVisibility = (layer: DraftingLayer) => {
    const hidden = !layer.hidden;
    if (!applyDraftingEdit(updateDraftingLayer(document, layer.id, { hidden }))) return;
    if (hidden) {
      setSelectedContinuationId("");
      activateSelectTool();
    }
    setNotice(layer.name + (hidden ? " hidden." : " visible."));
  };

  const updateWireRoute = (wireId: string, points: SchematicGraphicPoint[]) => {
    if (!document.wires.some((wire) => wire.id === wireId && !wire.branchOfWireId)) return false;
    return updateDocument({ ...document, wires: document.wires.map((wire) => wire.id === wireId ? { ...wire, points } : wire), revision: document.revision + 1 });
  };

  const addSelectedWireRoutePoint = () => {
    if (!selectedWire || selectedWire.branchOfWireId) return;
    const anchors = terminalAnchors(document);
    const from = anchors.find((anchor) => anchor.endpoint.componentId === selectedWire.from.componentId && anchor.endpoint.terminalId === selectedWire.from.terminalId);
    const to = anchors.find((anchor) => anchor.endpoint.componentId === selectedWire.to.componentId && anchor.endpoint.terminalId === selectedWire.to.terminalId);
    if (!from || !to) { setNotice("Could not find the selected wire's catalog terminal positions."); return; }
    const hidden = new Set(document.draftingLayers?.filter((layer) => layer.hidden).map((layer) => layer.id));
    const currentPoints = selectedWire.points.length ? selectedWire.points : automaticWireBends(from, to, wireRouteObstacles(document.components.filter(({ layerId }) => !hidden.has(layerId ?? "")), drawingGrid.units === "mm"), selectedWire.autoRouteGrid);
    const points = appendWireRoutePoint(from, to, currentPoints, from.vertical ?? false, to.vertical ?? false, snapSpacing);
    if (points.length === currentPoints.length) { setNotice("This route already has a point at the available position."); return; }
    if (!updateWireRoute(selectedWire.id, points)) return;
    setWireRouteEditId(selectedWire.id);
    setNotice("Route point added. Drag its handle to edit the wire path.");
  };

  const resetSelectedWireRoute = () => {
    if (!selectedWire || selectedWire.branchOfWireId) return;
    const autoRouteGrid = snapSpacing ?? undefined;
    if (selectedWire.points.length === 0 && selectedWire.autoRouteGrid === autoRouteGrid) return;
    const wires = document.wires.map(wire => wire.id === selectedWire.id ? { ...wire, points: [], autoRouteGrid } : wire);
    if (!updateDocument({ ...document, wires, revision: document.revision + 1 })) return;
    setNotice("Wire route reset to its automatic orthogonal path.");
  };

  const reconnectSelectedWire = (side: "from" | "to" = "to") => {
    if (!selectedWire) return;
    setWireRouteEditId("");
    setWireMode(true);
    setWireStart(side === "from" ? selectedWire.to : selectedWire.from);
    setWireBranchStart(null);
    setReconnectSide(side);
    setReconnectingWireId(selectedWire.id);
    setNotice(`Reconnecting ${selectedWire.netName ?? selectedWire.id}: choose a replacement ${side === "from" ? "source" : "target"} terminal.`);
  };

  const removeSelectedWire = () => {
    if (!selectedWire) return;
    const before = document.wires.length;
    const updated = removeWire(document, selectedWire.id);
    if (!updateDocument(updated)) return;
    setSelectedWireId("");
    setWireRouteEditId("");
    if (wireBranchStart && !updated.wires.some((wire) => wire.id === wireBranchStart.wireId)) { setWireStart(null); setWireBranchStart(null); }
    const removedCount = before - updated.wires.length;
    setNotice(removedCount > 1 ? `Wire ${selectedWire.netName ?? selectedWire.id} and ${removedCount - 1} dependent branch${removedCount === 2 ? "" : "es"} removed. Use Undo to restore them.` : `Wire ${selectedWire.netName ?? selectedWire.id} removed. Use Undo to restore it.`);
  };

  const updateReference = (reference: string) => {
    if (!selectedComponent) return false;
    const normalized = reference.trim();
    if (!normalized) { setNotice("Enter a component designator."); return false; }
    if (normalized === selectedComponent.reference) return true;
    if (normalized.length > 12) {
      setNotice("Component reference labels are limited to 12 characters to keep the schematic legible.");
      return false;
    }
    if (document.components.some((component) => component.id !== selectedComponent.id && component.reference === normalized)) {
      setNotice(`Reference ${normalized} is already in use.`);
      return false;
    }
    return updateDocument({ ...document, components: document.components.map((component) => component.id === selectedComponent.id ? { ...component, reference: normalized } : component), revision: document.revision + 1 });
  };

  const updateDisplayName = (displayName: string) => {
    if (!selectedComponent || (isReferenceSheet && fixedReferenceComponentIds.has(selectedComponent.id))) return;
    const normalized = displayName.trim();
    if (normalized.length > 80) { setNotice("Component names are limited to 80 characters."); return; }
    const components = document.components.map((component) => {
      if (component.id !== selectedComponent.id) return component;
      const next = { ...component };
      if (normalized) next.displayName = normalized;
      else delete next.displayName;
      return next;
    });
    updateDocument({ ...document, components, revision: document.revision + 1 });
  };

  const updateTerminalLabel = (terminalId: string, label: string) => {
    if (!selectedComponent || (isReferenceSheet && fixedReferenceComponentIds.has(selectedComponent.id))) return;
    const terminals = selectedComponent.customTerminals ?? catalogById.get(selectedComponent.definitionId)?.terminals ?? [];
    const index = terminals.findIndex((terminal) => terminal.id === terminalId);
    if (index < 0) return;
    const normalized = label.trim();
    if (normalized.length > 8) { setNotice("Terminal display labels are limited to 8 characters."); return; }
    const fallback = displayTerminalLabel(selectedComponent.properties, index, terminals[index].label);
    const nextLabel = normalized && normalized !== fallback ? normalized : undefined;
    if (selectedComponent.terminalLabels?.[terminalId] === nextLabel) return;
    const terminalLabels = { ...(selectedComponent.terminalLabels ?? {}) };
    if (nextLabel === undefined) delete terminalLabels[terminalId];
    else terminalLabels[terminalId] = nextLabel;
    const components = document.components.map((component) => {
      if (component.id !== selectedComponent.id) return component;
      const next = { ...component };
      if (Object.keys(terminalLabels).length) next.terminalLabels = terminalLabels;
      else delete next.terminalLabels;
      return next;
    });
    updateDocument({ ...document, components, revision: document.revision + 1 });
  };

  const changeCustomTerminal = (terminalId: string, patch: Partial<Pick<TerminalDefinition, "kind" | "direction">>) => {
    if (!selectedComponent || !isUserSymbolDefinition(selectedComponent.definitionId) || (isReferenceSheet && fixedReferenceComponentIds.has(selectedComponent.id))) return;
    const result = editCustomTerminalContract(project, activeSheet.id, selectedComponent.id, terminalId, patch);
    if (!result.document) { setNotice(result.reason); return; }
    if (result.document !== document) updateDocument(result.document);
  };

  const changeCustomTerminalOffset = (terminalId: string, axis: "x" | "y", input: HTMLInputElement) => {
    if (!selectedComponent || !isUserSymbolDefinition(selectedComponent.definitionId) || !/^t[3-8]$/.test(terminalId) || (isReferenceSheet && fixedReferenceComponentIds.has(selectedComponent.id))) return;
    const base = selectedComponent.customTerminalOffsets?.[terminalId] ?? controlTerminalOffset(catalogById.get(selectedComponent.definitionId)?.simulationModelId ?? "user-indicator-symbol", terminalId) ?? { x: 0, y: 0 };
    if (base[axis] === input.valueAsNumber) return;
    const result = positionCustomTerminal(document, selectedComponent.id, terminalId, { ...base, [axis]: input.valueAsNumber });
    if (!result.ok) {
      input.value = String(base[axis]);
      setNotice(result.reason);
      return;
    }
    if (!updateDocument(result.document)) input.value = String(base[axis]);
  };

  const addCustomTerminal = () => {
    if (!selectedComponent || !isUserSymbolDefinition(selectedComponent.definitionId) || (isReferenceSheet && fixedReferenceComponentIds.has(selectedComponent.id))) return;
    const terminals = selectedComponent.customTerminals ?? catalogById.get(selectedComponent.definitionId)?.terminals ?? [];
    if (terminals.length >= 8) { setNotice("User-defined symbols support up to 8 terminals."); return; }
    const id = ["t1", "t2", "t3", "t4", "t5", "t6", "t7", "t8"].find((candidate) => !terminals.some((terminal) => terminal.id === candidate)) ?? "t8";
    const next = [...terminals, { id, label: id.toUpperCase(), kind: "control" as const, direction: "bidirectional" as const }];
    if (!updateDocument({ ...document, components: document.components.map((component) => component.id === selectedComponent.id ? { ...component, customTerminals: next } : component), revision: document.revision + 1 })) return;
    setNotice(`${id.toUpperCase()} added. Choose its type, direction, label, and wire connections in Properties.`);
  };

  const removeCustomTerminal = (terminalId: string) => {
    if (!selectedComponent || !isUserSymbolDefinition(selectedComponent.definitionId) || (isReferenceSheet && fixedReferenceComponentIds.has(selectedComponent.id))) return;
    const terminals = selectedComponent.customTerminals ?? catalogById.get(selectedComponent.definitionId)?.terminals ?? [];
    if (terminals.length <= 2 || terminalId === "t1" || terminalId === "t2") { setNotice("Keep the base T1 and T2 identities; remove added terminals when no longer needed."); return; }
    if (document.wires.some((wire) => [wire.from, wire.to].some((endpoint) => endpoint.componentId === selectedComponent.id && endpoint.terminalId === terminalId))) { setNotice("Disconnect this terminal before removing it."); return; }
    const continuation = findTerminalContinuation(project, { sheetId: activeSheet.id, endpoint: { componentId: selectedComponent.id, terminalId } });
    if (continuation) { setNotice(`Disconnect ${selectedComponent.reference}.${terminalId.toUpperCase()} from continuation ${continuation.label} before removing it.`); return; }
    const customTerminals = terminals.filter((terminal) => terminal.id !== terminalId);
    const terminalLabels = { ...(selectedComponent.terminalLabels ?? {}) }; delete terminalLabels[terminalId];
    if (!updateDocument({ ...document, components: document.components.map((component) => { if (component.id !== selectedComponent.id) return component; const next = { ...component, customTerminals } as ComponentInstance; if (Object.keys(terminalLabels).length) next.terminalLabels = terminalLabels; else delete next.terminalLabels; const customTerminalOffsets = { ...(component.customTerminalOffsets ?? {}) }; delete customTerminalOffsets[terminalId]; if (Object.keys(customTerminalOffsets).length) next.customTerminalOffsets = customTerminalOffsets; else delete next.customTerminalOffsets; return next; }), revision: document.revision + 1 })) return;
    setNotice(`${terminalId.toUpperCase()} removed.`);
  };

  const updateSelectedDraftingColor = (draftingColor: string | undefined) => {
    if (!selectedComponent || (isReferenceSheet && fixedReferenceComponentIds.has(selectedComponent.id))) return;
    applyDraftingEdit(updateEntityDrafting(document, { kind: "components", id: selectedComponent.id }, { draftingColor }));
  };

  const updateSelectedProperty = (property: string, rawValue: string | boolean) => {
    if (!selectedComponent) return false;
    const definition = catalogById.get(selectedComponent.definitionId);
    if (!definition) {
      setNotice("The selected catalog definition is unavailable.");
      return false;
    }
    const schemaValue = definition.propertiesSchema[property];
    if (schemaValue === undefined) {
      setNotice("That property is not part of the selected catalog definition.");
      return false;
    }
    let value: string | number | boolean;
    if (typeof schemaValue === "number") {
      const parsed = typeof rawValue === "string" && rawValue.trim() ? Number(rawValue) : Number.NaN;
      if (!Number.isFinite(parsed)) {
        setNotice("Enter a finite numeric parameter value.");
        return false;
      }
      if (definition.simulationModelId === "indicator-lamp-v1" && property === "ratedVoltageV" && parsed < 0) {
        setNotice("Enter a positive indicator voltage, or 0 to leave it unrated.");
        return false;
      }
      value = parsed;
    } else if (typeof schemaValue === "boolean") {
      if (typeof rawValue !== "boolean") return false;
      value = rawValue;
    } else {
      if (typeof rawValue !== "string" || (property !== "program" && !rawValue.trim()) || rawValue.trim().length > (property === "program" ? 2048 : 80)) {
        setNotice("Program allows up to 2048 characters; other text parameters require 1–80 characters.");
        return false;
      }
      value = rawValue.trim();
    }
    if (value === (selectedComponent.properties[property] ?? schemaValue)) return false;
    const nextTerminals = genericTopologyTerminalsForChange(definition.id, property, value);
    if (nextTerminals === null) {
      setNotice("That terminal configuration is unavailable for this generic component profile.");
      return false;
    }
    let nextDocument = updateComponentProperty(document, selectedComponent.id, property, value);
    if (definition.id === "rittal.ax.1031000.included-plate" && property === "customBoreDiameterMm") {
      if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value >= 25) {
        setNotice("Enter a bore diameter from 0 to less than 25 mm. Zero shows the centres.");
        return false;
      }
    } else if (drawingGrid.units === "mm" && panelHardwareDimensions(definition.id) && property.endsWith("Mm")) {
      const rail = definition.symbolId === "panel-din-rail";
      if (typeof value !== "number" || !Number.isFinite(value) || value <= 0 ||
          (rail && property === "cutLengthMm" && value > Number(definition.propertiesSchema.stockLengthMm))) {
        setNotice(rail ? "Enter a positive cut length within the stock length." : "Enter a positive hardware dimension.");
        return false;
      }
      if (rail && property !== "cutLengthMm") {
        setNotice("Only the cut length can change on this catalog rail.");
        return false;
      }
      if (!canPlaceComponent(nextDocument.components, selectedComponent.id, selectedComponent.x, selectedComponent.y, undefined, undefined, placementLayout(document))) {
        setNotice("The edited hardware dimensions overlap another component.");
        return false;
      }
    }
    if (nextTerminals) {
      const connected = connectedComponentTerminals(project, activeSheet, selectedComponent.id);
      const updatedTopology = applyGenericTopologyTerminals(nextDocument, selectedComponent.id, definition.terminals, nextTerminals, connected);
      if (updatedTopology.reason) { setNotice(updatedTopology.reason); return false; }
      nextDocument = updatedTopology.document;
    }
    if (!updateDocument(nextDocument)) return false;
    setNotice(`${selectedComponent.reference} parameter ${property} updated.`);
    return true;
  };

    const addSelectedCustomProperty = (rawName: string, value: string) => {
      if (!selectedComponent || (isReferenceSheet && fixedReferenceComponentIds.has(selectedComponent.id))) return false;
      const name = rawName.trim();
      const fields = selectedComponent.customProperties ?? {};
      if (!isValidCustomFieldName(name) || value.length > 240 || Object.keys(fields).length >= 20 || Object.keys(fields).some((key) => key.toLowerCase() === name.toLowerCase())) {
        setNotice("Use a unique field name of 1–40 characters and a value of at most 240 characters; a component can have up to 20 custom fields.");
        return false;
      }
      updateDocument({ ...document, components: document.components.map((component) => component.id === selectedComponent.id ? { ...component, customProperties: { ...fields, [name]: value } } : component), revision: document.revision + 1 });
      setNotice(`${selectedComponent.reference} custom field ${name} added. It does not affect simulation.`);
      return true;
    };

    const updateSelectedCustomProperty = (name: string, value: string) => {
      if (!selectedComponent || (isReferenceSheet && fixedReferenceComponentIds.has(selectedComponent.id))) return;
      const fields = selectedComponent.customProperties ?? {};
      if (!Object.prototype.hasOwnProperty.call(fields, name) || value.length > 240) return;
      updateDocument({ ...document, components: document.components.map((component) => component.id === selectedComponent.id ? { ...component, customProperties: { ...fields, [name]: value } } : component), revision: document.revision + 1 });
      setNotice(`${selectedComponent.reference} custom field ${name} updated. It does not affect simulation.`);
    };

    const renameSelectedCustomProperty = (previousName: string, rawName: string) => {
      if (!selectedComponent || (isReferenceSheet && fixedReferenceComponentIds.has(selectedComponent.id))) return false;
      const name = rawName.trim();
      const fields = selectedComponent.customProperties ?? {};
      if (!Object.prototype.hasOwnProperty.call(fields, previousName)) return false;
      if (!isValidCustomFieldName(name) || Object.keys(fields).some((key) => key !== previousName && key.toLowerCase() === name.toLowerCase())) {
        setNotice("Custom field names must be unique and 1–40 characters long.");
        return false;
      }
      if (name !== previousName) {
        const customProperties = Object.fromEntries(Object.entries(fields).map(([key, value]) => [key === previousName ? name : key, value]));
        updateDocument({ ...document, components: document.components.map((component) => component.id === selectedComponent.id ? { ...component, customProperties } : component), revision: document.revision + 1 });
        setNotice(`${selectedComponent.reference} custom field renamed to ${name}.`);
      }
      return true;
    };

    const removeSelectedCustomProperty = (name: string) => {
      if (!selectedComponent || (isReferenceSheet && fixedReferenceComponentIds.has(selectedComponent.id))) return;
      const fields = selectedComponent.customProperties ?? {};
      if (!Object.prototype.hasOwnProperty.call(fields, name)) return;
      const customProperties = Object.fromEntries(Object.entries(fields).filter(([key]) => key !== name));
      updateDocument({ ...document, components: document.components.map((component) => component.id === selectedComponent.id ? { ...component, customProperties } : component), revision: document.revision + 1 });
      setNotice(`${selectedComponent.reference} custom field ${name} removed.`);
    };

  const updateComponentStackOrder = (order: GraphicStackOrder) => {
    if (isReferenceSheet || !selectedComponent) return;
    const ids = selectedComponentIds.length ? selectedComponentIds : [selectedComponent.id];
    const reordered = reorderComponents(stackScope, ids, order);
    if (reordered === stackScope) return;
    const byId = new Map(reordered.map((component) => [component.id, component]));
    const components = document.components.map((component) => byId.get(component.id) ?? component);
    updateDocument({ ...document, components, revision: document.revision + 1 });
  };

  const applyComponentTransform = (id: string, transform: ComponentTransform) => {
    const instance = document.components.find((component) => component.id === id);
    if (!instance || (isReferenceSheet && fixedReferenceComponentIds.has(id))) return;
    const clearance = isReferenceSheet ? document.components.filter((component) => !fixedReferenceComponentIds.has(component.id)) : document.components;
    const result = transformComponent(document, id, transform, clearance);
    if (!result.ok) { setNotice(result.reason ?? "Component transform blocked."); return; }
    if (result.document === document) return;
    if (!updateDocument(result.document)) return;
    setNotice(transform.kind === "mirror" ? `${instance.reference} mirrored.` : transform.kind === "resize" ? `${instance.reference} size set to ${Math.round(transform.size * 100)}%.` : `${instance.reference} rotated to ${transform.rotation}°.`);
  };

  const updateSelectedSize = (rawValue: string) => {
    if (selectedComponent) applyComponentTransform(selectedComponent.id, { kind: "resize", size: Number(rawValue) / 100 });
  };

  const nudgeSelectedComponent = (deltaX: number, deltaY: number) => {
    if (!selectedComponent) return;
    const componentIds = selectedComponentIds.includes(selectedComponent.id) ? selectedComponentIds : [selectedComponent.id];
    if (isReferenceSheet && componentIds.some((id) => fixedReferenceComponentIds.has(id))) {
      setNotice("Reference DOL symbols are fixed in this increment. Newly placed component instances can be moved on the grid.");
      return;
    }
    const step = snapSpacing ?? 20;
    const offset = (origin: number, direction: number) => direction === 0 ? 0 :
      snapDrawingCoordinate(origin + direction * step, snapSpacing) - origin;
    const result = moveComponentsByOffset(document, componentIds, offset(selectedComponent.x, deltaX), offset(selectedComponent.y, deltaY));
    if (!result.ok) { setNotice(result.reason ?? "Move blocked: keep symbols and labels inside the sheet and clear of neighbors."); return; }
    if (result.document !== document && !updateDocument(result.document)) return;
    setNotice(`${componentIds.length} selected component${componentIds.length === 1 ? "" : "s"} moved; terminal-level wire topology is preserved.`);
  };

  const updateSelectedPosition = (axis: "x" | "y", rawValue: string) => {
    if (!selectedComponent || !rawValue.trim() || (isReferenceSheet && fixedReferenceComponentIds.has(selectedComponent.id))) return undefined;
    const rawPosition = Number(rawValue);
    if (!Number.isFinite(rawPosition)) return undefined;
    if (rawPosition === selectedComponent[axis]) return rawPosition;
    const position = snapSpacing === null ? rawPosition : snapDrawingCoordinate(rawPosition, snapSpacing);
    const delta = position - selectedComponent[axis];
    const result = moveComponentsByOffset(document, [selectedComponent.id], axis === "x" ? delta : 0, axis === "y" ? delta : 0);
    if (!result.ok) { setNotice(result.reason ?? "Position rejected."); return undefined; }
    return result.document === document || updateDocument(result.document) ? position : undefined;
  };

  const dragComponent = (componentId: string, x: number, y: number) => {
    if (isReferenceSheet) return;
    const component = document.components.find((item) => item.id === componentId);
    if (!component) return;
    const componentIds = selectedComponentIds.includes(componentId) ? selectedComponentIds : [componentId];
    const result = moveComponentsByOffset(document, componentIds,
      snapDrawingCoordinate(x, snapSpacing) - component.x,
      snapDrawingCoordinate(y, snapSpacing) - component.y, snapSpacing === null ? 2 : undefined);
    if (!result.ok) { setNotice(result.reason ?? "Move rejected."); return; }
    if (result.document === document) return;
    if (!updateDocument(result.document)) return;
    setNotice(`${componentIds.length} selected component${componentIds.length === 1 ? "" : "s"} moved; connected wire endpoints are preserved.`);
  };

  const removeSelectedComponent = () => {
    if (!selectedComponent) return;
    if (isReferenceSheet && fixedReferenceComponentIds.has(selectedComponent.id)) {
      setNotice("Reference DOL symbols cannot be removed from this supported model. Remove placed instances from a free sheet instead.");
      return;
    }
    const result = removeComponent(document, selectedComponent.id);
    if (!updateDocument(result.document)) return;
    if (wireStart?.componentId === selectedComponent.id || (wireBranchStart && !result.document.wires.some((wire) => wire.id === wireBranchStart.wireId))) { setWireStart(null); setWireBranchStart(null); }
    if (selectedWireId && !result.document.wires.some((wire) => wire.id === selectedWireId)) setSelectedWireId("");
    setComponentSelection("");
    setNotice(`${selectedComponent.reference} removed${result.removedWireCount ? ` with ${result.removedWireCount} connected wire${result.removedWireCount === 1 ? "" : "s"}` : ""}. Use Undo to restore it.`);
  };

  const duplicateSelectedComponent = () => {
    if (!selectedComponent || isReferenceSheet) return;
    const definition = catalogById.get(selectedComponent.definitionId);
    if (!definition) { setNotice("The selected catalog definition is unavailable."); return; }
    const copy = duplicateComponentInstance(document.components, selectedComponent, `component-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, definition.referencePrefix, placementLayout(document), snapSpacing);
    if (!copy) { setNotice("No clear position is available for another copy on this sheet."); return; }
    if (!updateDocument({ ...document, components: [...document.components, copy], revision: document.revision + 1 })) return;
    selectComponent(copy.id);
    setNotice(`${copy.reference} duplicated from ${selectedComponent.reference}. No wires were copied; connect the terminals you choose.`);
  };

  const saveDrawingGrid = (grid: DrawingGrid) => {
    if (isReferenceSheet || !validDrawingGrid(grid)) return;
    if (grid.displaySpacing === drawingGrid.displaySpacing && grid.snapSpacing === drawingGrid.snapSpacing && grid.snapEnabled === drawingGrid.snapEnabled && (grid.units ?? "du") === (drawingGrid.units ?? "du")) return;
    if (drawingGrid.units === "mm" && grid.units !== "mm" && document.graphics?.some(graphic =>
      !graphic.points && !setSchematicGraphicBounds(graphic, graphic))) {
      setNotice("This sheet contains precision geometry below the minimum span for drawing units.");
      return;
    }
    const next = { ...document, drawingGrid: grid, revision: document.revision + 1 };
    if ((grid.units ?? "du") !== (drawingGrid.units ?? "du") && document.components.some(component =>
      !component.customSymbolGraphics?.length && panelHardwareDimensions(component.definitionId, component.properties) &&
      !canPlaceComponent(document.components, component.id, component.x, component.y, undefined, undefined, placementLayout(next)))) {
      setNotice("Move the panel hardware to a clear area before changing drawing units.");
      return;
    }
    updateDocument(next);
  };

  const savePrintLayout = (layout: PrintLayout) => {
    if (isReferenceSheet) return;
    if (!validPrintLayout(layout)) { setNotice("Enter valid paper dimensions, margin and drawing scale."); return; }
    if (JSON.stringify(layout) === JSON.stringify(document.printLayout)) return;
    updateDocument({ ...document, printLayout: layout, revision: document.revision + 1 });
    setNotice("Print layout updated.");
  };

  const removePrintLayout = () => {
    if (isReferenceSheet || !document.printLayout) return;
    const { printLayout: _layout, ...drawing } = document;
    updateDocument({ ...drawing, revision: document.revision + 1 });
  };

  const fitPrintFrame = () => {
    if (!document.printLayout || !drawingViewport.width || !drawingViewport.height) return;
    setFreeCamera(fitDrawingCamera(printFrameBounds(document.printLayout), drawingViewport));
  };

  const saveGuides = (guides: DrawingGuide[]) => {
    updateDocument({ ...document, guides, revision: document.revision + 1 });
  };

  const addDrawingGuide = (axis: DrawingGuide["axis"], coordinate: number) => {
    if (isReferenceSheet || !Number.isFinite(coordinate)) return;
    const guides = document.guides ?? [];
    if (guides.length >= MAX_DRAWING_GUIDES) { setNotice("This sheet has reached its drawing guide limit."); return; }
    if (guides.some(guide => guide.axis === axis && guide.coordinate === coordinate)) return;
    saveGuides([...guides, { id: crypto.randomUUID(), axis, coordinate, locked: false, hidden: false }]);
  };

  const updateDrawingGuide = (id: string, patch: Partial<Pick<DrawingGuide, "coordinate" | "locked" | "hidden">>) => {
    const guides = document.guides ?? [];
    const guide = guides.find(item => item.id === id);
    if (!guide || (patch.coordinate !== undefined && (guide.locked || !Number.isFinite(patch.coordinate)))) return;
    if (Object.entries(patch).every(([key, value]) => guide[key as keyof DrawingGuide] === value)) return;
    saveGuides(guides.map(item => item.id === id ? { ...item, ...patch } : item));
  };

  const removeDrawingGuide = (id: string) => {
    const guides = document.guides ?? [];
    if (guides.some(guide => guide.id === id && !guide.locked)) saveGuides(guides.filter(guide => guide.id !== id));
  };

  const zoomSchematicAroundCenter = (nextZoom: number) => {
    if (!isReferenceSheet) { setFreeCamera((camera) => ({ ...camera, zoom: nextZoom })); return; }
    const viewport = window.document.querySelector<HTMLElement>(".drawing-area .schematic-wrap");
    if (!viewport) { setSchematicZoom(nextZoom); return; }
    const centerX = (viewport.scrollLeft + viewport.clientWidth / 2) / schematicZoom;
    const centerY = (viewport.scrollTop + viewport.clientHeight / 2) / schematicZoom;
    setSchematicZoom(nextZoom);
    window.requestAnimationFrame(() => {
      viewport.scrollLeft = centerX * nextZoom - viewport.clientWidth / 2;
      viewport.scrollTop = centerY * nextZoom - viewport.clientHeight / 2;
    });
  };

  const revealLinkedDrawing = (bounds: { x: number; y: number; width: number; height: number }) => {
    if (!drawingViewport.width || !drawingViewport.height) return;
    const fitted = fitDrawingCamera(bounds, drawingViewport);
    setFreeCamera(camera => ({ center: fitted.center, zoom: Math.min(camera.zoom, fitted.zoom) }));
  };

  const openLinkedGraphic = (sheetId: string, graphic: SchematicGraphic) => {
    selectSheet(sheetId);
    selectGraphic(graphic.id);
    revealLinkedDrawing({
      x: Math.min(graphic.x1, graphic.x2), y: Math.min(graphic.y1, graphic.y2),
      width: Math.abs(graphic.x2 - graphic.x1), height: Math.abs(graphic.y2 - graphic.y1),
    });
  };

  const fitSchematicContent = (scope: "drawing" | "selection" = "drawing") => {
    const viewport = window.document.querySelector<HTMLElement>(".drawing-area .schematic-wrap");
    const svg = viewport?.querySelector<SVGSVGElement>("svg.schematic");
    if (!viewport || !svg) return;
    const measured = svgDrawingBounds(svg, scope === "selection"
      ? ".schematic-component.selected, .wire.selected-wire, [data-drawing-selected], .project-continuation-marker.selected"
      : ".schematic-component, .wire, [data-graphic-id], [data-annotation-id], .project-continuation-marker, .terminal-pin-markers");
    if (!measured && scope === "selection") { setNotice("Select a drawing object to fit the selection."); return; }
    const bounds = measured ?? { x: 0, y: 0, width: 1100, height: 780 };
    if (!isReferenceSheet) { setFreeCamera(fitDrawingCamera(bounds, { width: viewport.clientWidth, height: viewport.clientHeight })); return; }
    const nextZoom = Math.max(.25, Math.min(2, (viewport.clientWidth - 48) / Math.max(1, bounds.width), (viewport.clientHeight - 48) / Math.max(1, bounds.height)));
    const centerX = bounds.x + bounds.width / 2;
    const centerY = bounds.y + bounds.height / 2;
    setSchematicZoom(nextZoom);
    window.requestAnimationFrame(() => {
      viewport.scrollLeft = centerX * nextZoom - viewport.clientWidth / 2;
      viewport.scrollTop = centerY * nextZoom - viewport.clientHeight / 2;
    });
  };

  const rotateSelectedComponent = () => {
    if (!selectedComponent) return;
    const rotation = ((selectedComponent.rotation + 90) % 360) as ComponentInstance["rotation"];
    applyComponentTransform(selectedComponent.id, { kind: "rotate", rotation });
  };

  return (
    <>
    <main inert={locked} data-hidden-chrome={hiddenChrome.join(" ")} className={isLabPage ? ("app-shell lab-route-active" + (labChrome ? "" : " lab-chrome-hidden")) : isReferenceSheet ? "app-shell" : "app-shell floating-studio"}>
      {textEditor?.sheetId === activeSheet.id && <form className="canvas-text-editor" aria-label="Canvas text box"
        style={{ left: textEditor.left, top: textEditor.top }}
        onSubmit={event => {
          event.preventDefault();
          const fields = new FormData(event.currentTarget);
          const text = String(fields.get("text") ?? "").trim();
          const lines = text.split(/\r?\n/);
          if (!text || text.length > 500 || lines.length > 8 || lines.some(line => line.length > 160)) {
            const field = event.currentTarget.elements.namedItem("text") as HTMLTextAreaElement;
            field.setCustomValidity("Enter up to eight lines, each no longer than 160 characters.");
            field.reportValidity();
            return;
          }
          const existing = document.annotations ?? [];
          const annotation = { ...textEditor.annotation, text };
          const annotations = existing.some(item => item.id === annotation.id)
            ? existing.map(item => item.id === annotation.id ? annotation : item) : [...existing, annotation];
          if (!updateDocument({ ...document, annotations, revision: document.revision + 1 })) return;
          selectAnnotation(annotation.id);
          setTextEditor(null);
        }}
        onKeyDown={event => {
          if (event.key === "Escape") { event.stopPropagation(); setTextEditor(null); }
          if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) { event.preventDefault(); event.currentTarget.requestSubmit(); }
        }}>
        <label>Text<textarea autoFocus name="text" rows={3} maxLength={500} defaultValue={textEditor.annotation.text} onChange={event => event.currentTarget.setCustomValidity("")} /></label>
        <div><button type="button" onClick={() => setTextEditor(null)}>Cancel</button><button type="submit" className="primary">Apply</button></div>
      </form>}
      {!isLabPage && <details className="studio-chrome-menu">
        <summary>Canvas panels</summary>
        <div>{chromeControls.map(([id, label]) => <label key={id}><input type="checkbox" checked={!hiddenChrome.includes(id)}
          onChange={event => {
            const visible = event.target.checked;
            if (visible && id === "library") setComponentPanelOpen(true);
            if (visible && id === "properties") setRightPanelOpen(true);
            setHiddenChrome(current => visible ? current.filter(item => item !== id) : [...current, id]);
          }} />{label}</label>)}
          <button type="button" onClick={() => setHiddenChrome(chromeControls.map(([id]) => id))}>Hide all</button>
          <button type="button" onClick={() => setHiddenChrome([])}>Restore all</button>
        </div>
      </details>}
      {componentContextMenu && contextComponent && <div className="component-context-menu" role="menu" aria-label={`Actions for ${contextComponent.reference}`} style={{ left: componentContextMenu.x, top: componentContextMenu.y }} onContextMenu={(event) => event.preventDefault()}>
        <strong>{contextComponent.reference} · {catalogById.get(contextComponent.definitionId)?.name ?? "Component"}</strong>
        <button role="menuitem" onClick={() => setComponentContextMenu(null)}>Properties and terminals</button>
        <button role="menuitem" onClick={() => { setComponentContextMenu(null); toggleWireMode(); }}>Wire terminals</button>
        <button role="menuitem" disabled={isReferenceSheet && fixedReferenceComponentIds.has(contextComponent.id)} onClick={() => { setComponentContextMenu(null); rotateSelectedComponent(); }}>Rotate 90°</button>
        <button role="menuitem" disabled={isReferenceSheet} onClick={() => { setComponentContextMenu(null); applyComponentTransform(contextComponent.id, { kind: "mirror" }); }}>Mirror symbol</button>
        <button role="menuitem" disabled={isReferenceSheet || selectedDefinition.id === contextComponent.definitionId || !catalogById.has(selectedDefinition.id)} onClick={() => {
          setComponentContextMenu(null);
          setReplacement({ sheetId: activeSheet.id, componentId: contextComponent.id, definitionId: selectedDefinition.id });
          setNotice("Choose where each connected terminal should move.");
        }}>Replace with {selectedDefinition.name}</button>
        <button role="menuitem" disabled={isReferenceSheet} onClick={() => { setComponentContextMenu(null); duplicateSelectedComponent(); }}>Duplicate</button>
        <button role="menuitem" className="danger" disabled={isReferenceSheet && fixedReferenceComponentIds.has(contextComponent.id)} onClick={() => { setComponentContextMenu(null); removeSelectedComponent(); }}>Delete component</button>
      </div>}
      <header className="app-header">
        <div className="brand-lockup">
          <img src={`${import.meta.env.BASE_URL}assets/hephzibah-behulah-official.jpg`} alt="Hephzibah Behulah" />
          <div className="brand-identity"><strong>Hephzibah Behulah</strong><small>GLOBAL · HB ELEKTRONIKER</small></div>
          <div className="product-brand"><strong>⚡ Adigun<span>ElectroCAD</span></strong><small>BY HB ELEKTRONIKER</small></div>
        </div>
        <div className="project-status"><button type="button" title="Name and save project" onClick={saveLocally}><strong>{project.name}</strong></button><span className={isRunning ? "simulation-pill active" : "simulation-pill"}>{isRunning ? t.running : t.stopped}</span></div>
        <HeaderUtilities saved={lastSaveConfirmed && !dirty && !botEditsUnsaved} signedIn={Boolean(authUser && !anonymousSession)} accountOpen={authOpen} locale={locale} theme={theme} search={search} grid={showGrid} onAccount={() => {if(authOpen)dismissAccount();else setAuthOpen(true);}} onDismissAccount={dismissAccount} onLocale={onLocale} onTheme={(value) => setTheme(value as Theme)} onSearch={setSearch} onGrid={setShowGrid} onHelp={() => setHelpOpen(true)} />
      </header>

      {isLabPage && <><nav className="lab-route-nav" aria-label="Laboratory navigation"><a href="#studio">← {t.backStudio}</a><strong>{t.laboratory}</strong></nav><button type="button" className="lab-chrome-toggle" aria-expanded={labChrome} onClick={() => setLabChrome(value => !value)}>{labChrome ? "Hide lab panels" : "Show lab panels"}</button></>}

      {!isLabPage &&       <LiveCopilot key={workspace.generation} canvas={document} projectId={project.id} catalog={catalogById} selectedId={selectedComponentId} simulationState={isRunning ? "running" : runtimeDocument ? "paused" : "stopped"} liveOutput={activeSheetModelRuns.find((run) => run.componentId === selectedComponentId)?.output} owner={workspace.owner ?? workspace.key("copilot")} cloudOwner={authUser && !anonymousSession ? authUser.id : null} activation={botActivation} onShow={() => setBotActivation((value) => value + 1)} onUnread={setBotUnread} onOpen={setBotOpen} editable={!isReferenceSheet} onApply={(next) => { if(!renderAuthority())throw new Error("Account changed."); if (isReferenceSheet) throw new Error("Reference-sheet wiring is fixed. Use a free sheet for Bot wire fixes."); if (!updateDocument(next)) throw new Error("The edit affects a locked drafting layer."); setBotEditsUnsaved(true); setNotice("Bot wire fix applied without saving. Undo reverses it. Sign in and explicitly save to preserve it."); }} />}

      <nav className="menu-row" aria-label="Project actions" onPointerOver={(event) => {
        const current = resolveTopLevelMenu(event.target as Element, event.currentTarget);
        if (!current || event.pointerType !== "mouse") return;
        const projectsMenu = event.currentTarget.querySelector<HTMLDetailsElement>(".projects-menu");
        if (projectsMenuPinnedRef.current && projectsMenu && current !== projectsMenu) return;
        current.open = true;
        if (current.matches(".projects-menu")) setProjectsMenuOpen(true);
        event.currentTarget.querySelectorAll<HTMLDetailsElement>("details[open]").forEach((menu) => {
          if (!shouldCloseSiblingMenu(current, menu)) return;
          if (menu.matches(".projects-menu")) closeProjectsMenu();
          else menu.open = false;
        });
      }} onMouseLeave={(event) => {
        const nav = event.currentTarget;
        window.setTimeout(() => {
          nav.querySelectorAll<HTMLDetailsElement>("details[open]").forEach((menu) => {
            // Include the absolutely positioned popover in the hover check.
            if (shouldCloseMenuOnPointerLeave(menu.matches(".projects-menu"), menu.matches(":hover"), projectsMenuPinnedRef.current)) {
              if (menu.matches(".projects-menu")) closeProjectsMenu();
              else menu.open = false;
            }
          });
        }, 240);
      }} onPointerDownCapture={(event) => {
        const target = event.target as Element;
        if (shouldPinProjectsMenuOnInteraction(Boolean(target.closest(".projects-menu")), Boolean(target.closest(".projects-menu > summary, .project-menu-close")))) {
          setProjectsMenuPinned(true);
          setProjectsMenuOpen(true);
        }
      }} onClickCapture={(event) => {
        const target = event.target as Element;
        if (target.closest(".projects-menu")) {
          if (target.closest(".project-menu-close")) window.setTimeout(closeProjectsMenu, 0);
          return;
        }
        if (target.closest(".menu-popover button, .menu-popover input")) {
          const nav = event.currentTarget;
          window.setTimeout(() => {
            nav.querySelectorAll<HTMLDetailsElement>("details[open]").forEach((menu) => { menu.open = false; });
            closeProjectsMenu();
          }, 0);
        }
      }}>
        <details><summary>{t.file}</summary><div className="menu-popover"><button onClick={restoreDol}>{t.restore}</button><button onClick={saveLocally}>{t.save}</button><button onClick={() => void saveToCloud()}>Save to cloud</button><button onClick={()=>loadLocalSave()}>Load local save</button><button onClick={()=>loadLocalSave(true)}>{a.recovery}</button><button onClick={() => void loadFromCloud()}>Load cloud project</button><button onClick={exportProject}>{t.export}</button><button onClick={() => exportSchematicSvg()}>Export SVG</button><button onClick={() => exportSchematicSvg("frame")}>Export frame SVG</button><button onClick={exportSchematicPng}>Export PNG</button>{metricProfiles.length > 0 && <button onClick={exportMetricProfiles}>Export metric profiles DXF</button>}<button onClick={printSchematic}>Print schematic</button><button onClick={printWorkbook}>Print project PDF</button><label className="menu-file-control">Import JSON<input type="file" accept="application/json,.json" onChange={importProject} /></label>{!isReferenceSheet && <label className="menu-file-control">Import custom component<input aria-label="Import custom component" type="file" accept="application/json,.json" onChange={importCustomComponent} /></label>}{selectedComponent && isUserSymbolDefinition(selectedComponent.definitionId) && <><button onClick={exportCustomComponent}>Export custom component</button><button onClick={() => { try { setNotice(saveCustomComponentToBank(selectedComponent) ? "Component saved in My Components." : "The browser could not save the component bank."); } catch (error) { setNotice(error instanceof Error ? error.message : "The component could not be saved."); } }}>Save to My Components</button></>}</div></details>
        <details><summary>{t.edit}</summary><div className="menu-popover"><button onClick={undo} disabled={!history.undo.length}>{t.undo}</button><button onClick={redo} disabled={!history.redo.length}>{t.redo}</button></div></details>

        <details><summary>{t.view}</summary><div className="menu-popover view-menu-popover"><button aria-pressed={!componentPanelOpen && !rightPanelOpen && consoleCollapsed} onClick={() => {
          const focus = componentPanelOpen || rightPanelOpen || !consoleCollapsed;
          setComponentPanelOpen(!focus);
          setRightPanelOpen(!focus);
          setConsoleCollapsed(true);
        }}>Focus Canvas</button><button onClick={() => zoomSchematicAroundCenter(1)}>Actual Size · 100%</button><button onClick={() => setShowGrid((value) => !value)} aria-pressed={showGrid}>Grid</button>{!isReferenceSheet && <button aria-pressed={showGuideEditor} onClick={() => { setShowGuideEditor(value => !value); setRightPanelOpen(true); setRightDockView("properties"); }}>Drawing guides</button>}{!isReferenceSheet && <button aria-pressed={showGridEditor} onClick={() => { setShowGridEditor(value => !value); setRightPanelOpen(true); setRightDockView("properties"); }}>Grid settings</button>}{!isReferenceSheet && <button aria-pressed={showPrintLayout} onClick={() => { setShowPrintLayout(value => !value); setRightPanelOpen(true); setRightDockView("properties"); }}>Print layout</button>}{!isReferenceSheet && document.printLayout && <button onClick={fitPrintFrame}>Fit Print Frame</button>}{!isReferenceSheet && <>{document.draftingLayers?.map((layer) => <button key={layer.id} type="button" aria-pressed={!layer.hidden} onClick={() => toggleDraftingLayerVisibility(layer)}>Layer visibility · {layer.name}</button>)}{document.draftingLayers?.map((layer) => <button key={layer.id} type="button" aria-pressed={layer.locked === true} onClick={() => { if (applyDraftingEdit(updateDraftingLayer(document, layer.id, { locked: !layer.locked }))) setNotice(layer.name + (layer.locked ? " unlocked." : " locked.")); }}>Layer lock · {layer.name}</button>)}<button onClick={() => fitSchematicContent("selection")}>Fit Selection</button><button onClick={() => setFreeCamera(camera => ({ ...camera, center: { x: 0, y: 0 } }))}>Go to Origin</button></>}</div></details>
        <details><summary>{t.insert}</summary><div className="menu-popover"><button onClick={addSelectedComponent}>{t.component}</button></div></details>
        <details><summary>{t.electrical}</summary><div className="menu-popover"><button onClick={() => setNotice(`${topologyIssues.length ? `${topologyIssues.length} topology issue(s) found.` : t.valid}.`)}>Validate</button><button onClick={beginCrossSheetContinuation} disabled={project.sheets.length < 2}>Add sheet continuation</button><button onClick={beginExtendSelectedContinuation} disabled={!selectedContinuation || project.sheets.every((sheet) => selectedContinuation.points.some((point) => point.sheetId === sheet.id))}>Extend selected continuation</button></div></details>
        <details><summary>{t.simulation}</summary><div className="menu-popover"><button onClick={startSimulation}>▶ {t.run}</button><button onClick={pauseSimulation}>Ⅱ {t.pause}</button><button onClick={stopSimulation}>■ {t.stop}</button></div></details>
        <button onClick={() => setReportsOpen((open) => !open)} aria-expanded={reportsOpen}>{t.reports}</button>
        <button onClick={() => setHelpOpen(true)}>{t.help}</button>
        <details className="projects-menu" ref={projectsMenuRef} open={projectsMenuOpen}><summary aria-expanded={projectsMenuOpen} onClick={(event) => { event.preventDefault(); const nextOpen = !projectsMenuPinnedRef.current; setProjectsMenuPinned(nextOpen); setProjectsMenuOpen(nextOpen); }}>{t.projects}</summary><div className="menu-popover project-menu-popover"><div className="project-menu-heading"><strong>{t.projects}</strong><button type="button" className="project-menu-close" aria-label="Close Projects menu" title="Close Projects menu" onClick={closeProjectsMenu}>×</button></div><ProjectLibraryPanel active templates={templateLibrary} selected={selectedTemplate} verification={selectedTemplateVerification} activeDocument={document} onSelect={setSelectedTemplateId} onLoad={loadTemplate} onOpenWorkbook={openFeederWorkbook} onOpenFourSheetWorkbook={openFourSheetDolWorkbook} onOpenStarDeltaWorkbook={openFourSheetStarDeltaWorkbook} onOpenReversingWorkbook={openFourSheetReversingWorkbook} onOpenTwoMotorWorkbook={openFourSheetTwoMotorWorkbook} onOpenAnalogWorkbook={openFourSheetAnalogLevelWorkbook} onOpenPneumaticWorkbook={openFourSheetPneumaticWorkbook} onOpenPlcSensorWorkbook={openThreeSheetPlcSensorWorkbook} onOpenVfdWorkbook={openFourSheetVfdFeederWorkbook} onOpenEngineeringDrawing={openEngineeringDrawing} /></div></details>
        <a className="lab-route-link" href="#LAB">{t.laboratory} →</a>
      </nav>

      <section className="tool-row" aria-label="CAD and simulation tools">
        <div className="tool-group" aria-label="Selection and editing"><span className="tool-group-label">{t.edit}</span><div className="tool-group-actions">
          <button className={!wireMode && !annotationMode && !graphicMode && !crossSheetContinuationMode && !reconnectingWireId && !wireRouteEditId ? "tool-button selected" : "tool-button"} onClick={activateSelectTool} aria-pressed={!wireMode && !annotationMode && !graphicMode && !crossSheetContinuationMode && !reconnectingWireId && !wireRouteEditId}>⌖<span>Select</span></button>
          <button className="tool-button" onClick={addSelectedComponent}>⊞<span>{t.insert}</span></button>
          <button className="tool-button" onClick={undo} disabled={!history.undo.length} aria-label="Undo last project edit">↶<span>{t.undo}</span></button>
          <button className="tool-button" onClick={redo} disabled={!history.redo.length} aria-label="Redo last project edit">↷<span>{t.redo}</span></button>
        </div></div>
        <div className="tool-group" aria-label="Drawing tools"><span className="tool-group-label">Draw</span><div className="tool-group-actions">
          <button className={wireMode ? "tool-button selected" : "tool-button"} onClick={toggleWireMode}>⌁<span>Wiring</span></button>
          {!isReferenceSheet && <>
            <button className={annotationMode ? "tool-button selected" : "tool-button"} onClick={() => { const nextMode = !annotationMode; setAnnotationMode(nextMode); setGraphicMode(null); setWireMode(false); setWireStart(null); setSelectedAnnotationId(""); setSelectedGraphicId(""); setSelectedGraphicIds([]); setComponentSelection(""); setSelectedWireId(""); setNotice(nextMode ? "Click the sheet to place a text annotation." : "Text placement ended."); }}>T<span>Text</span></button>
            <button className={graphicMode === "line" ? "tool-button selected" : "tool-button"} onClick={() => activateGraphicTool("line")} aria-label="Draw line">／<span>Line</span></button>
            <button className={graphicMode === "rectangle" ? "tool-button selected" : "tool-button"} onClick={() => activateGraphicTool("rectangle")} aria-label="Draw rectangle">▭<span>Rectangle</span></button>
            <button className={graphicMode === "ellipse" ? "tool-button selected" : "tool-button"} onClick={() => activateGraphicTool("ellipse")} aria-label="Draw ellipse">◯<span>Ellipse</span></button>
            <button className={graphicMode === "polyline" ? "tool-button selected" : "tool-button"} onClick={() => activateGraphicTool("polyline")} aria-label="Draw polyline">⌁<span>Polyline</span></button>
            <button className={graphicMode === "polygon" ? "tool-button selected" : "tool-button"} onClick={() => activateGraphicTool("polygon")} aria-label="Draw polygon">⬠<span>Polygon</span></button>
            <button className={graphicMode === "freehand" ? "tool-button selected" : "tool-button"} onClick={() => activateGraphicTool("freehand")} aria-label="Draw freehand path">✎<span>Freehand</span></button>
          </>}
        </div></div>
        <div className="tool-group" aria-label="Canvas view"><span className="tool-group-label">{t.view}</span><div className="tool-group-actions">
          <button onClick={() => zoomSchematicAroundCenter(isReferenceSheet ? Math.max(.25, Math.round((currentZoom - .1) * 100) / 100) : Math.max(MIN_FREE_ZOOM, currentZoom / 1.15))} disabled={currentZoom <= (isReferenceSheet ? .25 : MIN_FREE_ZOOM)} aria-label="Zoom out">−</button>
          <output className="zoom-readout" aria-label="Schematic zoom">{currentZoom < .1 ? Number((currentZoom * 100).toPrecision(2)) : Math.round(currentZoom * 100)}%</output>
          <button onClick={() => zoomSchematicAroundCenter(isReferenceSheet ? Math.min(2, Math.round((currentZoom + .1) * 100) / 100) : Math.min(MAX_FREE_ZOOM, currentZoom * 1.15))} disabled={currentZoom >= MAX_FREE_ZOOM} aria-label="Zoom in">＋</button>
          <button onClick={() => fitSchematicContent()} aria-label="Fit drawing content in canvas" aria-keyshortcuts="F" title="Fit drawing (F)">Fit</button>
          <button onClick={() => setShowGrid((value) => !value)} aria-pressed={showGrid}>▦ Grid</button>
        </div></div>
        <div className="tool-group tool-group-assistant" aria-label="Design assistant"><span className="tool-group-label">Assistant</span><div className="tool-group-actions">
          <button id="adigun-bot-launcher" className="bot-button" onClick={() => setBotActivation((value) => value + 1)} aria-expanded={botOpen}>◌ Adigun BOT{botUnread && <span className="bot-unread" aria-label="Pending Bot suggestion">●</span>}</button>
        </div></div>
        <div className="tool-group tool-group-simulation" aria-label="Simulation controls"><span className="tool-group-label">{t.simulation}</span><div className="tool-group-actions">
          <button className="run" onClick={startSimulation}>▶ {t.run}</button>
          <button onClick={pauseSimulation}>Ⅱ {t.pause}</button>
          <button className="danger" onClick={stopSimulation}>■ {t.stop}</button>
          <button onClick={() => runAction("trip-overload")} disabled={!isReferenceSheet}>⚠ Trip F1</button>
        </div></div>
      </section>

      {!isReferenceSheet && <div className="focus-canvas-top" aria-label="Canvas indicators and utilities">
        <div className="focus-canvas-telemetry">
          <span>{Math.round(currentZoom * 100)}% zoom</span>
          <span>{document.components.length} components</span>
          <span>{isRunning ? "Simulation running" : "Simulation stopped"}</span>
        </div>
        <div className="focus-canvas-utilities">
          {(!componentPanelOpen || !rightPanelOpen) && <button type="button" aria-label="Show Studio panels" title="Show Studio panels" onClick={() => { setComponentPanelOpen(true); setRightPanelOpen(true); setConsoleCollapsed(true); }}>Studio panels</button>}
          <button type="button" aria-label="Canvas help" title="Canvas help" onClick={() => setHelpOpen(true)}>?</button>
          <button type="button" aria-label="Fit to Screen" title="Fit to Screen (F)" onClick={() => fitSchematicContent()}>⛶</button>
          <button type="button" aria-label="Grid settings" title="Grid settings" onClick={() => { setShowGridEditor(true); setRightPanelOpen(true); setRightDockView("properties"); }}>⚙</button>
        </div>
      </div>}

      <section className={`workspace${componentPanelOpen ? "" : " component-panel-collapsed"}${rightPanelOpen ? "" : " properties-panel-collapsed"}`}>
        {!isReferenceSheet && <div className="focus-canvas-hud" aria-label="Focus Canvas controls">
          <div className="focus-canvas-palette">
            <input aria-label="Search component dock" placeholder="Search components" value={search} onChange={event => setSearch(event.target.value)} />
            <select aria-label="Place catalog component" value="" onChange={event => {
              const id = event.target.value;
              if (!id) return;
              activateSelectTool();
              setSelectedDefinitionId(id);
              setPlacementDefinitionId(id);
              setNotice("Click a clear canvas position to place the component, or press Escape to cancel.");
            }}>
              <option value="" disabled>{filteredCatalog.length ? "Choose component" : "No matching components"}</option>
              {filteredCatalog.slice(0, 30).map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
            </select>
          </div>
          <div className="focus-canvas-simulation" aria-label="Canvas simulation">
            <button type="button" onClick={isRunning ? stopSimulation : startSimulation}>{isRunning ? "■ Stop" : "▶ Run"}</button>
            <button type="button" onClick={stopSimulation}>Reset</button>
          </div>
        </div>}
        <aside className="panel component-panel">
          <div className="panel-title"><strong hidden={!componentPanelOpen}>Component Library</strong><span hidden={!componentPanelOpen}>{componentLibraryCatalog.length} selectable models · source-backed and generic</span><button type="button" className="panel-toggle" aria-expanded={componentPanelOpen} aria-label={componentPanelOpen ? "Close component library" : "Open component library"} title={componentPanelOpen ? "Close component library" : "Open component library"} onClick={() => setComponentPanelOpen((open) => !open)}>{componentPanelOpen ? "‹" : "›"}</button></div>
          <div className="component-panel-content" hidden={!componentPanelOpen}>
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search catalog" aria-label="Search component library" />
          {componentPanelOpen && <CatalogTree onDragPreview={setCatalogDragId} key={search} definitions={filteredCatalog} customComponents={customComponentsById} selectedId={selectedDefinitionId} searching={Boolean(search.trim())} onSelect={(id) => { activateSelectTool(); setSelectedDefinitionId(id); setComponentSelection(""); setSelectedWireId(""); setSelectedContinuationId(""); setSelectedAnnotationId(""); setSelectedGraphicId(""); setRightDockView("properties"); setRightPanelOpen(true); if (!isReferenceSheet) { setPlacementDefinitionId(id); setNotice("Click a clear canvas position to place the component, or press Escape to cancel."); } }} />}
          <section className="component-card">
            <div className="card-heading"><strong>{selectedDefinition.name}</strong><button className={favorites.includes(selectedDefinition.id) ? "favorite active" : "favorite"} onClick={() => setFavorites((items) => items.includes(selectedDefinition.id) ? items.filter((id) => id !== selectedDefinition.id) : [...items, selectedDefinition.id])} aria-label="Toggle component favorite">★</button></div>
            <ComponentSymbolPreview instance={customComponentsById.get(selectedDefinition.id)} definition={selectedDefinition} />
            <p>{selectedDefinition.description}</p>
            <dl><dt>Reference</dt><dd>{selectedDefinition.referencePrefix}</dd><dt>Terminals</dt><dd>{selectedDefinition.terminals.map((terminal) => terminal.label).join(", ")}</dd><dt>Support</dt><dd>{selectedDefinition.simulationSupport}</dd></dl>
            <button className="primary wide" onClick={addSelectedComponent}>Insert into drawing</button>
          </section>
          </div>
        </aside>

        {quickInspector && quickInspector.sheetId === activeSheet.id && selectedComponent?.id === quickInspector.componentId &&
          <div className="quick-component-inspector" role="dialog" aria-label="Quick component properties"
            style={{ left: quickInspector.x, top: quickInspector.y }}
            onKeyDown={event => { if (event.key === "Escape") { event.stopPropagation(); setQuickInspector(null); } }}>
            <button type="button" aria-label="Close quick properties" onClick={() => setQuickInspector(null)}>×</button>
            <label>Designator<input autoFocus key={selectedComponent.id + selectedComponent.reference}
              defaultValue={selectedComponent.reference} maxLength={12}
              onBlur={event => {
                const input = event.currentTarget;
                const normalized = input.value.trim();
                input.value = updateReference(normalized) ? normalized : selectedComponent.reference;
              }}
              onKeyDown={event => { if (event.key === "Enter") event.currentTarget.blur(); }} /></label>
            {Object.entries(catalogById.get(selectedComponent.definitionId)?.propertiesSchema ?? {})
              .filter(([property, value]) => typeof value === "number" && !property.startsWith("runtime"))
              .slice(0, 1).map(([property, initial]) => {
                const value = String(selectedComponent.properties[property] ?? initial);
                return <label key={property}>{formatPropertyLabel(property)}<input key={value} defaultValue={value} inputMode="decimal"
                  onBlur={event => { if (event.currentTarget.value !== value && !updateSelectedProperty(property, event.currentTarget.value)) event.currentTarget.value = value; }}
                  onKeyDown={event => { if (event.key === "Enter") event.currentTarget.blur(); }} /></label>;
              })}
          </div>}
        <section ref={drawingAreaRef} className="drawing-area" aria-label={`${activeSheet.name} schematic canvas`} onDoubleClick={event => {
          const annotationId = event.target instanceof Element ? event.target.closest("[data-annotation-id]")?.getAttribute("data-annotation-id") : null;
          const annotation = (document.annotations ?? []).find(item => item.id === annotationId);
          if (annotation && !isReferenceSheet) { event.stopPropagation(); openTextEditor(annotation, event.clientX, event.clientY); return; }
          if (!selectedComponent || isReferenceSheet || wireMode || graphicMode || annotationMode || placementDefinitionId ||
            !(event.target instanceof SVGElement && event.target.closest(".schematic-component.selected"))) return;
          setQuickInspector({ sheetId: activeSheet.id, componentId: selectedComponent.id,
            x: Math.max(8, Math.min(event.clientX + 12, window.innerWidth - 256)),
            y: Math.max(8, Math.min(event.clientY + 12, window.innerHeight - 220)) });
          setRightPanelOpen(false);
        }} onKeyDown={event => {
          const canvasTarget = event.target instanceof SVGElement && event.target.closest("svg.schematic");
          if (!event.defaultPrevented && canvasTarget && !event.altKey && !wireMode && !graphicMode && !annotationMode && !placementDefinitionId) {
            const key = event.key.toLowerCase();
            const modifier = event.ctrlKey || event.metaKey;
            let command: (() => void) | undefined;
            if (modifier) {
              if (key === "z") command = event.shiftKey ? redo : undo;
              else if (key === "y" && !event.shiftKey) command = redo;
              else if (key === "d" && !event.shiftKey) {
                if (selectedGraphic) command = duplicateSelectedGraphic;
                else if (selectedComponent) command = duplicateSelectedComponent;
              } else if (key === "c" && !event.shiftKey && !isReferenceSheet && selectedComponent) {
                command = () => {
                  componentClipboard.current = copyComponentSelection(document, selectedComponentIds.length ? selectedComponentIds : [selectedComponent.id]);
                  setNotice(`Copied ${componentClipboard.current.components.length} components and ${componentClipboard.current.wires.length} internal wires.`);
                };
              } else if (key === "v" && !event.shiftKey && !isReferenceSheet && componentClipboard.current) {
                command = () => {
                  const clipboard = componentClipboard.current;
                  if (!clipboard) return;
                  const pasted = pasteComponentSelection(document, clipboard, `paste-${crypto.randomUUID()}`,
                    source => catalogById.get(source.definitionId)?.referencePrefix ?? "X");
                  if (!pasted) { setNotice("No clear position is available for the copied components."); return; }
                  if (!updateDocument({ ...document, revision: document.revision + 1,
                    components: [...document.components, ...pasted.components], wires: [...document.wires, ...pasted.wires] })) return;
                  selectComponents(pasted.components.map(component => component.id), false);
                  setNotice(`Pasted ${pasted.components.length} components and ${pasted.wires.length} internal wires.`);
                };
              }
            } else if (!event.shiftKey) {
              if (key === "delete" || key === "backspace") {
                if (selectedWireIds.length) command = () => {
                  const withoutWires = selectedWireIds.reduce(removeWire, document);
                  const updated = selectedComponentIds.reduce((current, id) => removeComponent(current, id).document, withoutWires);
                  if (!updateDocument(updated)) return;
                  setComponentSelection("");
                  setSelectedWireId("");
                  setNotice("Selection removed. Use Undo to restore it.");
                };
                else if (selectedGraphic) command = removeSelectedGraphic;
                else if (selectedAnnotationId) command = removeSelectedAnnotation;
                else if (selectedWireId) command = removeSelectedWire;
                else if (selectedContinuationId) command = removeSelectedContinuation;
                else if (selectedComponent) command = removeSelectedComponent;
              } else if (!isReferenceSheet && selectedComponent) {
                if (key === "r") command = rotateSelectedComponent;
                else if (key === "x" || key === "y") {
                  command = () => applyComponentTransform(selectedComponent.id, {
                    kind: "mirror", axis: key === "x" ? "horizontal" : "vertical",
                  });
                }
              }
            }
            if (command) {
              event.preventDefault();
              if (!event.repeat) command();
              return;
            }
          }
          if (!event.defaultPrevented && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey &&
            event.key.toLowerCase() === "f" && event.target instanceof SVGElement && event.target.closest("svg.schematic")) {
            event.preventDefault();
            fitSchematicContent();
            return;
          }
          if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
            (!selectedGraphic && !selectedComponent) || isReferenceSheet || wireMode || graphicMode || annotationMode ||
            !(event.target instanceof SVGSVGElement && event.target.classList.contains("schematic"))) return;
          const dx = Number(event.key === "ArrowRight") - Number(event.key === "ArrowLeft");
          const dy = Number(event.key === "ArrowDown") - Number(event.key === "ArrowUp");
          if (!dx && !dy) return;
          event.preventDefault();
          if (selectedGraphic) {
            const step = snapSpacing ?? 1;
            moveGraphic(selectedGraphic.id, dx * step, dy * step);
          } else {
            nudgeSelectedComponent(dx, dy);
          }
        }}>
          <div className="sheet-tabs-dock"><div className="sheet-tabs" role="tablist" aria-label="Project sheets">{project.sheets.map((sheet, index) => <div key={sheet.id} className={`sheet-tab ${sheet.id === activeSheet.id ? "active" : ""} ${draggedSheetId === sheet.id ? "dragging" : ""}`} draggable onDragStart={(event) => { if ((event.target as HTMLElement).closest(".sheet-tab-remove")) { event.preventDefault(); return; } setDraggedSheetId(sheet.id); event.dataTransfer.effectAllowed = "move"; event.dataTransfer.setData("text/plain", sheet.id); }} onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = "move"; }} onDrop={(event) => { event.preventDefault(); const sourceId = event.dataTransfer.getData("text/plain") || draggedSheetId; moveSheetTab(sourceId, sheet.id); }} onDragEnd={() => setDraggedSheetId("")} title="Drag to reorder sheet"><button type="button" role="tab" aria-selected={sheet.id === activeSheet.id} className="sheet-tab-select" onClick={() => selectSheet(sheet.id)} onKeyDown={(event) => { if (!event.altKey || !["ArrowLeft", "ArrowRight"].includes(event.key)) return; event.preventDefault(); const target = project.sheets[index + (event.key === "ArrowLeft" ? -1 : 1)]; if (target) moveSheetTab(sheet.id, target.id); }}>{sheet.name} · Sheet {index + 1}</button><button type="button" className="sheet-tab-remove" aria-label={`Remove ${sheet.name}`} title="Remove sheet (Undo restores it)" disabled={project.sheets.length <= 1} onClick={(event) => { event.stopPropagation(); removeSheetTab(sheet.id); }}>×</button></div>)}</div>
            <button type="button" className="add-sheet-tab" onClick={addSheet} aria-label="Add free schematic sheet">＋ Sheet</button>
            <details className="sheet-picker">
              <summary aria-label={"Open sheet list, " + project.sheets.length + " open"} title="Open sheet list">{project.sheets.length} {project.sheets.length === 1 ? "sheet" : "sheets"} ▾</summary>
              <div>{project.sheets.map((sheet, index) => <button key={sheet.id} type="button" aria-current={sheet.id === activeSheet.id ? "page" : undefined}
                onClick={event => { selectSheet(sheet.id); event.currentTarget.closest("details")?.removeAttribute("open"); }}>{index + 1}. {sheet.name}</button>)}</div>
            </details>
          </div>
          <Schematic document={document} placementPreviewInstance={customComponentsById.get(catalogDragId || placementDefinitionId)} placementPreviewDefinitionId={isReferenceSheet || wireMode || graphicMode || annotationMode ? undefined : catalogDragId || placementDefinitionId} placementDragging={Boolean(catalogDragId)} symbolStates={symbolStates} selectedComponentId={selectedComponentId} selectedComponentIds={selectedComponentIds} selectedWireId={selectedWireId} selectedWireIds={selectedWireIds} wireRouteEditId={wireRouteEditId} onWireRouteChange={updateWireRoute} simulation={simulation} wireMode={wireMode} wireStart={wireStart} wireNotice={notice} wireBends={wireBends} alternateWireElbow={alternateWireElbow} onWireBend={wireMode && wireStart && !wireBranchStart && !crossSheetContinuationMode && !reconnectingWireId ? (point) => setWireBends((bends) => { const last = bends.at(-1); return last?.x === point.x && last.y === point.y ? bends : [...bends, point]; }) : undefined} onSelect={selectComponent} onGroupSelect={selectComponents} onWireSelect={selectWire} onWireBranchStart={selectWireBranch} onTerminalSelect={selectWireTerminal} onMove={isReferenceSheet ? undefined : dragComponent} onPlaceComponent={placementDefinitionId && !isReferenceSheet && !wireMode && !graphicMode && !annotationMode ? (x, y) => insertCatalogComponentAt(placementDefinitionId, x, y) : undefined} litIndicatorIds={litIndicatorIds} onComponentTransform={isReferenceSheet || reconnectingWireId || crossSheetContinuationMode ? undefined : applyComponentTransform} onComponentDrop={insertCatalogComponentAt} zoom={currentZoom} freeView={freeView} onAddGuide={isReferenceSheet ? undefined : addDrawingGuide} showGrid={showGrid} annotationMode={annotationMode} selectedAnnotationId={selectedAnnotationId} onAnnotationSelect={selectAnnotation} onAnnotationPlace={addAnnotationAt} onAnnotationMove={(id, x, y) => { const item = document.annotations?.find((annotation) => annotation.id === id); if (item) { selectAnnotation(id); updateDocument({ ...document, annotations: (document.annotations ?? []).map((annotation) => annotation.id === id ? { ...annotation, x: snapDrawingCoordinate(x, snapSpacing), y: snapDrawingCoordinate(y, snapSpacing) } : annotation), revision: document.revision + 1 }); } }} graphicMode={graphicMode} selectedGraphicId={selectedGraphicId} selectedGraphicIds={selectedGraphicIds} onGraphicSelect={selectGraphic} onGraphicCreate={addGraphic} onGraphicMove={moveGraphic} onGraphicResize={resizeGraphic} onGraphicVertexMove={moveGraphicVertex} onGraphicVertexInsert={insertGraphicVertex} onGraphicVertexDelete={deleteGraphicVertex} onComponentContextMenu={openComponentContextMenu} continuations={project.continuations ?? []} projectSheets={project.sheets} activeSheetId={activeSheet.id} onContinuationNavigate={(sheetId) => { setCrossSheetContinuationMode(false); setCrossSheetContinuationStart(null); setCrossSheetContinuationExtendId(""); selectSheet(sheetId); setWireMode(false); setComponentSelection(""); }} selectedContinuationId={selectedContinuationId} onContinuationSelect={selectContinuation} />
          <div className="canvas-caption">{isReferenceSheet ? <><strong>Editable reference project:</strong> breaker, START/STOP, overload and contactor states drive the simplified motor model. <button onClick={() => setNotice("This is an educational simplified model, not a real-world installation or protection-coordination calculation.")}>{t.limitations}</button></> : <><strong>Free schematic sheet:</strong> insert catalog components, connect compatible terminals and drag placed symbols freely.</>}</div>
        </section>

        <aside className="panel workspace-dock" aria-label="Properties and project library">
          <nav className="workspace-dock-tabs" aria-label="Right panel">
            <button type="button" hidden={!rightPanelOpen} aria-pressed={rightDockView === "properties"} onClick={() => setRightDockView("properties")}>{t.properties}</button>
            <button type="button" hidden={!rightPanelOpen} aria-pressed={rightDockView === "runtime"} onClick={() => setRightDockView("runtime")}>Runtime</button>
            <button type="button" hidden={!rightPanelOpen} aria-pressed={rightDockView === "diagnostics"} onClick={() => setRightDockView("diagnostics")}>Diagnostics</button>
            <button type="button" className="panel-toggle" aria-expanded={rightPanelOpen} aria-label={rightPanelOpen ? "Close right panel" : "Open right panel"} title={rightPanelOpen ? "Close right panel" : "Open right panel"} onClick={() => setRightPanelOpen((open) => !open)}>{rightPanelOpen ? "›" : "‹"}</button>
          </nav>
          <div className="dock-content properties-panel" hidden={!rightPanelOpen || rightDockView !== "properties"}>

            <div className="panel-title"><strong>{t.properties}</strong><span>{selectedContinuation?.label ?? selectedComponent?.reference ?? selectedAnnotation?.text ?? selectedGraphic?.name ?? (selectedWire ? selectedWire.netName ?? "Wire" : "—")}</span></div>
            {linkedPanelGraphics.length > 0 && <fieldset className="graphic-geometry graphic-device-properties" aria-label="Linked panel drawings">
              <legend>Linked panel drawings</legend>
              {linkedPanelGraphics.map(({ sheetId, sheetName, graphic }) =>
                <button key={JSON.stringify([sheetId, graphic.id])} type="button" onClick={() => openLinkedGraphic(sheetId, graphic)}>
                  {sheetName} · {graphic.name}{graphic.footprintReviewRequired && " · Review required"}
                </button>)}
            </fieldset>}
            {botEditsUnsaved && <p className="cloud-note">Bot edits are unsaved. Sign in to a permanent account to save them.</p>}
            {!isReferenceSheet && selectedComponent && catalogById.get(selectedComponent.definitionId) && <RuntimeControls component={selectedComponent} definition={catalogById.get(selectedComponent.definitionId)!} runtime={runtimeDocument?.components.find((component) => component.id === `${activeSheet.id}::${selectedComponent.id}`)} onClimateChange={(value) => setRuntimeDocument((current) => setCircuitClimateInput(current ?? resetCircuitClock(createProjectRuntimeDocument(project), catalogById), catalogById, `${activeSheet.id}::${selectedComponent.id}`, value))} onLevelChange={(value) => setRuntimeDocument((current) => setCircuitLevelInput(current ?? resetCircuitClock(createProjectRuntimeDocument(project), catalogById), catalogById, `${activeSheet.id}::${selectedComponent.id}`, value))} onChange={(property, value) => setRuntimeDocument((current) => setCircuitBooleanInput(current ?? resetCircuitClock(createProjectRuntimeDocument(project), catalogById), catalogById, `${activeSheet.id}::${selectedComponent.id}`, property, value))} />}
          {replacement && replacement.sheetId === activeSheet.id && selectedComponent?.id === replacement.componentId && <ComponentReplacementForm
            key={JSON.stringify(replacement)} project={project} sheet={activeSheet} instance={selectedComponent} definitionId={replacement.definitionId}
            onCancel={() => setReplacement(null)} onApply={mapping => {
              const result = replaceCatalogComponent(project, activeSheet.id, replacement.componentId, replacement.definitionId, mapping);
              if (result.reason) return result.reason;
              const next = result.project.sheets.find(sheet => sheet.id === activeSheet.id)!;
              const reason = lockedDraftingEditReason(document, next.document);
              if (reason) return reason;
              recordEdit(result.project);
              setReplacement(null);
              setNotice(linkedPanelGraphics.length ? "Component replaced. Review its linked drawing footprints." : "Component replaced and the selected terminal connections migrated.");
            }} />}
          {selectedContinuation ? <ContinuationProperties continuation={selectedContinuation} sheets={project.sheets} onCableCoreChange={updateSelectedCableCore} onLabelChange={(label) => updateSelectedContinuation({ label })} onColorChange={(conductorColor) => updateSelectedContinuation({ conductorColor })} onRemove={removeSelectedContinuation} /> : selectedWire ? <WireProperties wire={selectedWire} effectiveColor={resolveDraftingStyle(selectedWire, document.draftingLayers).draftingColor} onNetNameChange={renameSelectedWire} onColorChange={updateSelectedWireColor} onReconnect={reconnectSelectedWire} onRemove={removeSelectedWire} routeEditable={!isReferenceSheet && !selectedWire.branchOfWireId} routeEditing={wireRouteEditId === selectedWire.id} onRouteEditToggle={() => setWireRouteEditId(wireRouteEditId === selectedWire.id ? "" : selectedWire.id)} onRoutePointAdd={addSelectedWireRoutePoint} onRouteReset={resetSelectedWireRoute} routeResetAvailable={selectedWire.points.length > 0 || selectedWire.autoRouteGrid !== (snapSpacing ?? undefined)} /> : selectedComponent ? <Properties instance={selectedComponent} effectiveColor={resolveDraftingStyle(selectedComponent, document.draftingLayers).draftingColor} selectionCount={selectedComponentIds.length} stackCapabilities={isReferenceSheet ? undefined : canReorderSchematicGraphics(componentsInStackOrder(stackScope), selectedComponentIds.length ? selectedComponentIds : [selectedComponent.id])} onStackChange={updateComponentStackOrder} modelOutput={isReferenceSheet && fixedReferenceComponentIds.has(selectedComponent.id) ? undefined : activeSheetModelRuns.find((run) => run.componentId === selectedComponent.id)?.output} onReferenceChange={updateReference} onDisplayNameChange={updateDisplayName} onTerminalLabelChange={updateTerminalLabel} onCustomPropertyAdd={addSelectedCustomProperty} onCustomPropertyRename={renameSelectedCustomProperty} onCustomPropertyChange={updateSelectedCustomProperty} onCustomPropertyRemove={removeSelectedCustomProperty} onPropertyChange={updateSelectedProperty} onDraftingColorChange={updateSelectedDraftingColor} onSizeChange={updateSelectedSize} onPositionChange={updateSelectedPosition} onNudge={nudgeSelectedComponent} nudgeStep={snapSpacing ?? 20} onRotate={rotateSelectedComponent} onRotationChange={(rotation) => { if (selectedComponent) applyComponentTransform(selectedComponent.id, { kind: "rotate", rotation }); }} onDuplicate={duplicateSelectedComponent} onRemove={removeSelectedComponent} onCustomTerminalChange={changeCustomTerminal} onCustomTerminalAdd={addCustomTerminal} onCustomTerminalRemove={removeCustomTerminal} onCustomTerminalOffsetChange={changeCustomTerminalOffset} movable={!(isReferenceSheet && fixedReferenceComponentIds.has(selectedComponent.id))} /> : selectedAnnotation ? <AnnotationProperties annotation={selectedAnnotation} onChange={updateSelectedAnnotation} onRemove={removeSelectedAnnotation} /> : selectedGraphic ? <GraphicProperties graphic={selectedGraphic} deviceSheets={project.sheets.filter(sheet => sheet.id !== activeSheet.id)} onAddMountingMarks={addMountingMarks} onApplyProfile={applyGraphicProfile} onDeviceNavigate={link => {
            selectSheet(link.sheetId);
            selectComponent(link.componentId);
            const source = project.sheets.find(sheet => sheet.id === link.sheetId);
            const instance = source?.document.components.find(component => component.id === link.componentId);
            if (instance && source?.kind === "free-schematic") {
              const bounds = instanceFootprint(instance, source.document.drawingGrid?.units === "mm");
              revealLinkedDrawing({ x: bounds.left, y: bounds.top, width: bounds.right - bounds.left, height: bounds.bottom - bounds.top });
            }
          }} millimetres={drawingGrid.units === "mm"} selectionCount={selectedGraphicIds.length} stackCapabilities={canReorderSchematicGraphics(document.graphics ?? [], selectedGraphicIds.length ? selectedGraphicIds : [selectedGraphic.id])} onStackChange={(order) => updateGraphicStackOrder(selectedGraphicIds.length ? selectedGraphicIds : [selectedGraphic.id], order)} onChange={updateSelectedGraphic} onGeometryChange={(x1, y1, x2, y2) => resizeGraphic(selectedGraphic.id, x1, y1, x2, y2)} onDuplicate={duplicateSelectedGraphic} onRemove={removeSelectedGraphic} onMakeComponent={makeComponentFromGraphic} /> : <section className="catalog-properties-preview"><strong>{selectedDefinition.name}</strong><p>{selectedDefinition.description}</p><dl><dt>Reference</dt><dd>{selectedDefinition.referencePrefix}</dd><dt>Terminals</dt><dd>{selectedDefinition.terminals.map((terminal) => terminal.label).join(", ")}</dd><dt>{t.simulation}</dt><dd>{selectedDefinition.simulationSupport}</dd></dl><button type="button" className="primary wide" onClick={addSelectedComponent}>Insert into drawing</button></section>}
            {!isReferenceSheet && showGridEditor && <DrawingGridEditor grid={drawingGrid} onSave={saveDrawingGrid} />}
            {!isReferenceSheet && showPrintLayout && <PrintLayoutEditor layout={document.printLayout} millimetres={drawingGrid.units === "mm"} onSave={savePrintLayout} onRemove={removePrintLayout} />}
            {!isReferenceSheet && showGuideEditor && <DrawingGuideEditor guides={document.guides ?? []} onAdd={addDrawingGuide} onChange={updateDrawingGuide} onRemove={removeDrawingGuide} />}
            {draftingEntity && draftingTarget && <DraftingLayerFields key={draftingTarget.kind + ":" + draftingTarget.id} entity={draftingEntity} layers={document.draftingLayers ?? []} onChange={(patch) => applyDraftingEdit(updateEntityDrafting(document, draftingTarget, patch))} onCreateLayer={(name) => applyDraftingEdit(createEntityLayer(document, draftingTarget, name))} onLayerChange={(id, patch) => applyDraftingEdit(updateDraftingLayer(document, id, patch))} onMoveLayer={isReferenceSheet ? undefined : (id, offset) => { applyDraftingEdit(moveDraftingLayer(document, id, offset)); }} />}
            {isReferenceSheet ? <><section className="state-card"><strong>Simulation state</strong><div><span className={simulation.contactorEnergized ? "state-dot on" : "state-dot"} /> KM1 coil {simulation.contactorEnergized ? "energized" : "de-energized"}</div><div><span className={simulation.overloadTripped ? "state-dot fault" : "state-dot"} /> F1 {simulation.overloadTripped ? "tripped" : "healthy"}</div><div><span className={simulation.motorState === "running" ? "state-dot on" : "state-dot"} /> M1 {simulation.motorState}</div></section><section className="control-card"><strong>Operate DOL circuit</strong><button onClick={() => runAction(simulation.breakerClosed ? "open-breaker" : "close-breaker")}>{simulation.breakerClosed ? "Open Q1" : "Close Q1"}</button><button className="start" onMouseDown={() => runAction("press-start")} onMouseUp={() => runAction("release-start")} onMouseLeave={() => simulation.startPressed && runAction("release-start")}>START S1</button><button className="stop" onClick={() => runAction("press-stop")}>STOP S0</button><button onClick={() => runAction("reset-overload")} disabled={!simulation.overloadTripped}>Reset F1</button></section></> : <section className="state-card"><strong>Free sheet</strong><div>{isRunning ? "Simulation clock running." : runtimeDocument ? "Simulation clock paused or reset." : "Ready for runtime simulation."}</div><div>Run advances timers, thermal protection and other runtime models; Pause retains their state; Stop restores the design.</div></section>}
            {!isReferenceSheet && selectedComponent && catalogById.get(selectedComponent.definitionId)?.simulationModelId === "catalog-plc-digital-io" && <LadderEditor key={`${activeSheet.id}:${selectedComponent.id}`} program={String(selectedComponent.properties.program ?? "")} previewInputs={ladderPreviewInputs} onApply={(program) => updateSelectedProperty("program", program)} />}
            <p className="cloud-note">☁ {authUser ? anonymousSession ? "Guest preview: cloud inserts require a confirmed account." : "Cloud account connected. Save and load projects from File." : "Sign in to save and load cloud projects."}</p>
          </div>
          <div className="dock-content right-runtime" hidden={!rightPanelOpen || rightDockView !== "runtime"}>
            <div className="panel-title"><strong>Runtime</strong><span className={simulation.motorState === "running" ? "badge running" : "badge"}>{simulation.motorState.toUpperCase()}</span></div>
            <div className="console-section"><dl><dt>Voltage</dt><dd>{simulation.lineVoltageV.toFixed(0)} V</dd><dt>Current</dt><dd>{simulation.lineCurrentA.toFixed(1)} A</dd><dt>Speed</dt><dd>{simulation.motorSpeedRpm.toFixed(0)} rpm</dd><dt>Time</dt><dd>{(simulation.elapsedMs / 1000).toFixed(1)} s</dd></dl></div>
          </div>
          <div className="dock-content right-diagnostics" hidden={!rightPanelOpen || rightDockView !== "diagnostics"}>
            <div className="panel-title"><strong>{t.validation}</strong></div>
            {footprintIssues.length > 0 && <fieldset className="graphic-geometry graphic-device-properties" aria-label="Footprint issues">
              <legend>Footprint issues ({footprintIssues.length})</legend>
              {footprintIssues.map(({ sheetId, sheetName, graphic, missing }) =>
                <button key={JSON.stringify([sheetId, graphic.id])} type="button" onClick={() => openLinkedGraphic(sheetId, graphic)}>
                  {sheetName} · {graphic.name} · {missing ? "Missing schematic device" : "Review required"}
                </button>)}
            </fieldset>}
            <div className="console-section">{topologyIssues.length ? topologyIssues.map((issue) => <p className="issue" key={`${issue.code}-${issue.message}`}>{issue.message}</p>) : <p className="pass">✓ {t.valid} · {document.wires.length} terminal-to-terminal wires checked.</p>}<ModelRunSummary runs={activeSheetModelRuns} /><p className="muted">Component results are documented engineering abstractions; validate physical designs independently.</p></div>
            {panelGeometryIssues.length > 0 && <section className="console-section" aria-label="Panel geometry warnings">
              <strong>Panel geometry warnings</strong>
              {panelGeometryIssues.map(({ code, message, sheet, drawingTarget }, index) =>
                <div className="issue" key={JSON.stringify([sheet, code, message, index])}>
                  <p>{sheet} · {message}</p>
                  {drawingTarget?.sheetId && <button type="button" onClick={() => {
                    const target = project.sheets.find(item => item.id === drawingTarget.sheetId);
                    if (!target) return;
                    if ("graphicId" in drawingTarget) {
                      const graphic = target.document.graphics?.find(item => item.id === drawingTarget.graphicId);
                      if (graphic) openLinkedGraphic(target.id, graphic);
                    } else {
                      const component = target.document.components.find(item => item.id === drawingTarget.componentId);
                      if (!component) return;
                      selectSheet(target.id);
                      selectComponent(component.id);
                      const bounds = instanceFootprint(component, target.document.drawingGrid?.units === "mm");
                      revealLinkedDrawing({ x: bounds.left, y: bounds.top, width: bounds.right - bounds.left, height: bounds.bottom - bounds.top });
                    }
                  }}>{code.startsWith("panel-cutout-") ? "Open affected cutout" : "Open affected footprint"}</button>}
                </div>)}
            </section>}
            <div className="console-section event-log"><strong>Event log</strong>{simulation.events.slice(0, 4).map((event, index) => <p key={`${event}-${index}`}>{event}</p>)}</div>
          </div>
        </aside>
      </section>

      <section className={isLabPage ? "engineering-console lab-route-console" : "engineering-console editor-console"}>
        <nav className="console-tabs" aria-label="Engineering console">
          <button type="button" aria-pressed={consoleView === "labs"} onClick={() => setConsoleView("labs")}>Laboratories</button>
          <button type="button" className="console-collapse" aria-expanded={!consoleCollapsed} onClick={() => setConsoleCollapsed((collapsed) => !collapsed)}>{consoleCollapsed ? "Show console" : "Hide console"}</button>
        </nav>
        {isLabPage && <div className="console-view laboratory-view" aria-label="Laboratory controls and results" data-controls={labControls || undefined} data-results={labResults || undefined}>
          <nav className="lab-experiment-picker" aria-label="Experiments">
            {([["star", "Star–Delta"], ["reverse", "Forward / Reverse"], ["plc", "PLC & Analog"], ["industrial", "Industrial Devices"]] as const).map(([id, label]) =>
              <button key={id} type="button" aria-pressed={experiment === id} onClick={() => { setExperiment(id); const instruments = id === "plc" || id === "industrial"; setLabControls(instruments); setLabResults(instruments); }}>{label}</button>)}
          </nav>
          <nav className="lab-pane-picker" aria-label="Experiment panels">
            <button type="button" aria-pressed={labControls} onClick={() => setLabControls(value => !value)}>{t.controls}</button>
            <button type="button" aria-pressed={labResults} onClick={() => setLabResults(value => !value)}>Results</button>
          </nav>
        <div className="lab-experiment" hidden={experiment !== "star"}><StarDeltaLab onLoadCircuit={(circuit) => {
          const extended = tryAddFreeSheet(project);
          if (!extended) return;
          const sheet = extended.sheets.at(-1)!;
          recordEdit(replaceSheetDocument(extended, sheet.id, circuit));
          setActiveSheetId(sheet.id);
          setComponentSelection("motor");
          setSelectedWireId(""); setWireMode(false); setWireStart(null);
          setDirty(true);
          setNotice("Wired star–delta starter copied to a new editable sheet.");
          window.location.hash = "studio";
        }} /></div>
        <div className="lab-experiment" hidden={experiment !== "reverse"}><ReversingLab onLoadCircuit={(circuit) => {
          const extended = tryAddFreeSheet(project);
          if (!extended) return;
          const sheet = extended.sheets.at(-1)!;
          const next = replaceSheetDocument(extended, sheet.id, circuit);
          recordEdit(next);
          setActiveSheetId(sheet.id);
          setComponentSelection("breaker");
          setSelectedWireId("");
          setWireMode(false);
          setWireStart(null);
          setDirty(true);
          setNotice("Reversing power circuit copied to a new editable sheet.");
          window.location.hash = "studio";
        }} /></div>
          <div className="lab-experiment lab-instrument-grid" hidden={experiment !== "plc"}>
            <div className="lab-panel lab-controls-panel">
        <section className="console-section plc-lab" aria-label="PLC logic and analog signal laboratory"><h2>{t.controls}</h2><div className="plc-controls"><label>Input A (NO / NC)<input type="checkbox" checked={plcInputA} onChange={(event) => { setPlcPreviousInputA(plcInputA); setPlcInputA(event.target.checked); }} /></label><label>Input B<input type="checkbox" checked={plcInputB} onChange={(event) => setPlcInputB(event.target.checked)} /></label><label>Logic gate<select value={plcGate} onChange={(event) => setPlcGate(event.target.value as LogicGate)}><option value="and">AND</option><option value="or">OR</option><option value="not">NOT</option><option value="nand">NAND</option><option value="nor">NOR</option><option value="xor">XOR</option></select></label><label>Comparator<select value={plcComparator} onChange={(event) => setPlcComparator(event.target.value as Comparator)}><option value="greater-than">Greater than</option><option value="greater-or-equal">Greater than or equal to</option><option value="less-than">Less than</option><option value="less-or-equal">Less than or equal to</option><option value="equal-to">Equal to</option><option value="not-equal">Not equal to</option></select></label><label>Math block<select value={plcMath} onChange={(event) => setPlcMath(event.target.value as MathOperation)}><option value="add">Add</option><option value="subtract">Subtract</option><option value="multiply">Multiply</option><option value="divide">Divide</option></select></label><label>Value A<input type="number" value={plcLeft} onChange={(event) => setPlcLeft(Number(event.target.value) || 0)} /></label><label>Value B<input type="number" value={plcRight} onChange={(event) => setPlcRight(Number(event.target.value) || 0)} /></label><label>Level sensor {levelPercent}%<input type="range" min="0" max="100" value={levelPercent} onChange={(event) => setLevelPercent(Number(event.target.value))} /></label></div></section>
        <div className="plc-latch"><span>Set/Reset latch: {plcLatch ? "SET" : "RESET"}</span><button onClick={() => setPlcLatch((value) => setResetLatch(value, true, false))}>Set</button><button onClick={() => setPlcLatch((value) => setResetLatch(value, false, true))}>Reset</button></div>
            </div>
            <section className="lab-panel lab-results-panel"><h2>{t.liveResults}</h2><div className="plc-results"><span>NO {normallyOpen(plcInputA) ? "ON" : "OFF"} · NC {normallyClosed(plcInputA) ? "ON" : "OFF"}</span><span>Edge + {controlLab.edges.positive ? "ON" : "OFF"} · − {controlLab.edges.negative ? "ON" : "OFF"}</span><span>Gate {controlLab.logic ? "ON" : "OFF"} · Compare {controlLab.comparison ? "ON" : "OFF"} · Coil {controlLab.coil ? "ON" : "OFF"}</span><span>Math {controlLab.math.ok ? controlLab.math.value.toFixed(2) : controlLab.math.reason}</span><span>Level 4–20 mA: {controlLab.milliamp.toFixed(2)} mA → ADC {controlLab.raw} → DAC {controlLab.dac.toFixed(2)} mA</span></div></section>
          </div>
          <div className="lab-experiment lab-instrument-grid" hidden={experiment !== "industrial"}>
            <div className="lab-panel lab-controls-panel">
        <section className="console-section industrial-lab" aria-label="Industrial device laboratory"><h2>{t.controls}</h2><div className="plc-controls industrial-controls"><label>Actuator command<select value={industrialDirection} onChange={(event) => setIndustrialDirection(event.target.value as Direction)}><option value="extend">Extend</option><option value="retract">Retract</option><option value="hold">Hold</option></select></label><label>Hydraulic pressure {industrialPressureBar} bar<input type="range" min="0" max="250" value={industrialPressureBar} onChange={(event) => setIndustrialPressureBar(Number(event.target.value))} /></label><label>Zone temperature {industrialTemperatureC}°C<input type="range" min="0" max="40" value={industrialTemperatureC} onChange={(event) => setIndustrialTemperatureC(Number(event.target.value))} /></label><label>Solar irradiance {industrialSolarIrradiance} W/m²<input type="range" min="0" max="1000" value={industrialSolarIrradiance} onChange={(event) => setIndustrialSolarIrradiance(Number(event.target.value))} /></label><label>Cable current {industrialCableCurrentA} A<input type="range" min="0" max="100" value={industrialCableCurrentA} onChange={(event) => setIndustrialCableCurrentA(Number(event.target.value))} /></label><label>Safety channel A<input type="checkbox" checked={industrialSafetyA} onChange={(event) => setIndustrialSafetyA(event.target.checked)} /></label><label>Safety channel B<input type="checkbox" checked={industrialSafetyB} onChange={(event) => setIndustrialSafetyB(event.target.checked)} /></label></div></section>
            </div>
            <section className="lab-panel lab-results-panel"><h2>{t.liveResults}</h2><div className="industrial-results"><span>Pneumatic 5/2: {industrialLab.valve} · cylinder 1 s step: {industrialLab.cylinder.toFixed(0)}% · compressor {industrialLab.compressorLpm.toFixed(0)} L/min · FRL {industrialLab.frlBar.toFixed(1)} bar</span><span>Hydraulic pump {industrialLab.pumpLpm.toFixed(1)} L/min · cylinder {industrialLab.forceN.toFixed(0)} N · relief {industrialLab.reliefOpen ? "OPEN" : "CLOSED"}</span><span>HVAC next {industrialLab.temperatureNext.toFixed(2)}°C · thermostat {industrialLab.thermostat ? "ON" : "OFF"} · humidistat {industrialLab.humidistat ? "ON" : "OFF"} · damper {industrialLab.damper.toFixed(0)}%</span><span>Solar {industrialLab.solarW.toFixed(0)} W · battery forecast {industrialLab.batterySoc.toFixed(1)}% · inverter {industrialLab.inverterW.toFixed(0)} W · grid tie {industrialLab.gridTie ? "CLOSED" : "OPEN"}</span><span>Safety relay {industrialLab.safety ? "ENERGIZED" : "OPEN"} · light curtain {industrialLab.curtainClear ? "CLEAR" : "BLOCKED"} · phases {industrialLab.phaseHealthy ? "HEALTHY" : "FAILED"} · leakage {industrialLab.leakageTrip ? "TRIPPED" : "HEALTHY"}</span><span>100 m three-phase cable: {industrialLab.voltageDrop.toFixed(2)} V drop · {industrialLab.cableLoss.toFixed(1)} W loss</span></div></section>
          </div>
        </div>}
      </section>

      {reportsOpen && <ProjectReports projectName={project.name} sheetName={activeSheet.name} sheetReport={report} projectReport={projectReport} simulationReportFor={simulationReportFor} onExport={exportReport} onClose={() => setReportsOpen(false)} />}

      <footer><span>© {new Date().getFullYear()} Hephzibah Behulah</span><span>HB Elektroniker · AdigunElectroCAD</span><span role="status" aria-atomic="true">{notice}</span><span>{t.languageCoverage}</span></footer>
    </main>
    {helpOpen && <dialog ref={helpDialog} className="studio-help" aria-labelledby="studio-help-title" onClose={() => setHelpOpen(false)}>
      <h2 id="studio-help-title">AdigunElectroCAD · {t.help}</h2>
      <ol>
        <li><strong>{t.draw}.</strong> {t.helpDraw}</li>
        <li><strong>{t.runTitle}.</strong> {t.helpWire}</li>
      </ol>
      <form method="dialog"><button autoFocus>{t.close}</button></form>
    </dialog>}
    {ownedProjects&&<OwnedProjects closeLabel={a.close} title={ownedProjects.recovery?a.recovery:({en:"My browser projects",de:"Meine Browserprojekte",yo:"Àwọn iṣẹ́ aṣàwákiri mi",pcm:"My browser projects"})[locale]} entries={ownedProjects.entries} onOpen={id=>void openOwnedProject(id)} onClose={()=>setOwnedProjects(null)}/>}
    {manualSave&&<ManualProjectSave project={manualSave.snapshot} locale={locale} owner={manualSave.owner?.email??({en:"Guest workspace",de:"Gast-Arbeitsbereich",yo:"Ibi iṣẹ́ àlejò",pcm:"Guest workspace"})[locale]} guest={!manualSave.owner} preferred={manualSave.preferred} isCurrent={manualSave.valid} onClose={()=>setManualSave(null)}
      saveBrowser={async(candidate,valid)=>{if(!valid()||!manualSave.owner)throw Error("Account changed.");return ownedProjectStore(manualSave.owner.id,valid).save(candidate);}}
      saveCloud={async(candidate,valid)=>{if(!valid()||!manualSave.owner)throw Error("Account changed.");const authority=await verifiedAccount();if(!valid()||!authority||authority.user.id!==manualSave.owner.id||authority.authority.sessionEpoch!==activeAuthority.current?.sessionEpoch)throw Error("Account session changed.");const saved=await saveCloudProject(manualSave.owner.id,candidate,cloudProjectId||undefined,valid,authority.authority.accessToken);if(!valid()||saved.document.id!==candidate.id||saved.document.name!==candidate.name)throw Error("Save unconfirmed.");const selection={userId:manualSave.owner.id,projectId:saved.id};setCloudSelection(selection);rememberCloudProjectSelection(window.localStorage,selection);return{durable:true};}}
      onComplete={(candidate,_destination,durable)=>{if(!manualSave.valid()||manualSave.expiredGuest||latestProject.current!==manualSave.reference)return;latestProject.current=candidate;setProject(candidate);setDirty(!durable);setLastSaveConfirmed(durable);setBotEditsUnsaved(false);workspace.checkpoint(JSON.stringify(encodeProject(candidate)));if(candidate.id!==manualSave.snapshot.id)setCloudSelection(null);}}/>}
    {(authOpen || locked) && <dialog ref={authDialog} className={locked ? "auth-panel electro-auth-lock" : "auth-panel"} aria-label={a.title} onCancel={event=>{if(locked){event.preventDefault();window.location.hash="";}dismissAccount();}}>
      <div><strong>AdigunElectroCAD · {authUser ? a.title : codeSent ? a.code : authMode === "register" ? a.create : authMode === "reset-password" ? a.forgot : a.signIn}</strong><p>{locked ? guestState === "checking" ? a.checking : guestState === "unavailable" ? a.unavailable : a.expired : a.intro}</p></div>
      <button type="button" onClick={()=>{if(locked)window.location.hash="";dismissAccount();}}>{a.close}</button>
      {locked&&<a data-account-home href="#" onClick={()=>{authDialog.current?.close();dismissAccount();}}>{t.overview}</a>}
      {locked&&<div className="auth-actions"><label>{t.language}<select value={locale} onChange={event=>onLocale(event.target.value as Locale)}>{Object.entries(languages).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label><button type="button" onClick={()=>setTheme(theme==="dark"?"light":"dark")}>{t.theme}</button><button type="button" onClick={()=>setHelpOpen(true)}>{t.help}</button></div>}
      {guestState === "unavailable" && <button type="button" onClick={() => {if(workspace.owner)retryVerified.current?.();else setGuestRetry((n) => n + 1);}}>{workspace.owner?a.retrySession:a.retry}</button>}
      {(!authUser || anonymousSession) && <form className="auth-fields" onSubmit={(event) => {
        event.preventDefault();
        void authenticate(authMode);
      }}>
        {codeSent ? <label>{a.code}<input value={emailCode} onChange={(event) => setEmailCode(event.target.value)} inputMode="numeric" autoComplete="one-time-code" required pattern="[0-9]{6,10}" maxLength={10} /></label> : <>
          <label>{a.email}<input type="email" value={authEmail} onChange={(event) => setAuthEmail(event.target.value)} autoComplete="username" required /></label>
          <label>{authMode === "reset-password" ? a.newPassword : a.password}<input type={showAccountPassword ? "text" : "password"} value={authPassword} onChange={(event) => setAuthPassword(event.target.value)} autoComplete={authMode !== "sign-in" ? "new-password" : "current-password"} minLength={12} maxLength={256} required /></label>
          <button type="button" aria-pressed={showAccountPassword} onClick={()=>setShowAccountPassword(value=>!value)}>{showAccountPassword ? a.hidePassword : a.showPassword}</button>
        </>}
        <div className="auth-actions">
          <button disabled={authBusy}>{codeSent ? a.verify : authMode === "reset-password" ? a.sendReset : authMode === "register" ? a.create : a.signIn}</button>
          {!codeSent && authMode === "sign-in" && <button type="button" disabled={authBusy} onClick={()=>{setAuthMode("register");setAuthMessage("");}}>{a.create}</button>}
          <button type="button" disabled={authBusy} onClick={async () => {
            if(authSubmitting.current)return;
            if(codeSent){
              authSubmitting.current=true;setAuthBusy(true);
              try{await accountRequest({step:"cancel"});}catch{setAuthMessage(a.error);return;}finally{authSubmitting.current=false;setAuthBusy(false);}
            }
            workspace.cancelTransfer();guestConsent.current=null;setOfferGuestDraft(false);authRequestVersion.current++;
            setAuthMode(codeSent || authMode !== "sign-in" ? "sign-in" : "reset-password");
            setCodeSent(false); setEmailCode(""); setAuthPassword(""); setAuthMessage("");
          }}>{codeSent ? a.startAgain : authMode !== "sign-in" ? a.back : a.forgot}</button>
        </div>
      </form>}
      {authUser && !anonymousSession && <div className="auth-actions"><span>{authUser.email}</span><button type="button" onClick={()=>{dismissAccount();void loadLocalSave();}}>{a.myProjects}</button><button onClick={() => void signOutAccount()}>{a.signOut}</button></div>}
      {!authUser&&<><p>{a.guestWarning}</p>{!codeSent&&<label><input type="checkbox" checked={offerGuestDraft} onChange={event=>setOfferGuestDraft(event.target.checked)}/>{a.guestChoice}</label>}<button type="button" onClick={exportProject}>{a.guestExport}</button></>}
      {authMessage && <p className="auth-message" role="status">{authMessage}</p>}
    </dialog>}
    </>
  );
}

function Properties({ instance: savedInstance, effectiveColor, modelOutput, selectionCount, stackCapabilities, onStackChange, onReferenceChange, onDisplayNameChange, onTerminalLabelChange, onCustomPropertyAdd, onCustomPropertyRename, onCustomPropertyChange, onCustomPropertyRemove, onPropertyChange, onDraftingColorChange, onSizeChange, onPositionChange, onNudge, nudgeStep, onRotate, onRotationChange, onDuplicate, onRemove, onCustomTerminalChange, onCustomTerminalAdd, onCustomTerminalRemove, onCustomTerminalOffsetChange, movable }: { instance: ComponentInstance; effectiveColor?: string; modelOutput?: FunctionalModelResult; selectionCount: number; stackCapabilities?: GraphicStackCapabilities; onStackChange: (order: GraphicStackOrder) => void; onReferenceChange: (reference: string) => void; onDisplayNameChange: (displayName: string) => void; onTerminalLabelChange: (terminalId: string, label: string) => void; onCustomPropertyAdd: (name: string, value: string) => boolean; onCustomPropertyRename: (previousName: string, name: string) => boolean; onCustomPropertyChange: (name: string, value: string) => void; onCustomPropertyRemove: (name: string) => void; onPropertyChange: (property: string, value: string | boolean) => boolean; onDraftingColorChange: (color: string | undefined) => void; onSizeChange: (sizePercent: string) => void; onPositionChange: (axis: "x" | "y", value: string) => number | undefined; nudgeStep: number; onNudge: (deltaX: number, deltaY: number) => void; onRotate: () => void; onRotationChange: (rotation: ComponentInstance["rotation"]) => void; onDuplicate: () => void; onRemove: () => void; onCustomTerminalChange: (terminalId: string, patch: Partial<Pick<TerminalDefinition, "kind" | "direction">>) => void; onCustomTerminalAdd: () => void; onCustomTerminalRemove: (terminalId: string) => void; onCustomTerminalOffsetChange: (terminalId: string, axis: "x" | "y", input: HTMLInputElement) => void; movable: boolean }) {
  const definition = catalogById.get(savedInstance.definitionId);
  if (!definition) return <p className="empty">Catalog definition missing.</p>;
  const instance = { ...savedInstance, properties: { ...definition.propertiesSchema, ...savedInstance.properties } };
  return <section className="properties-form">{selectionCount > 1 && <p className="group-selection" aria-label="Group selection">{selectionCount} components selected. Arrow controls move the whole group.</p>}<label>Reference<input defaultValue={instance.reference} key={instance.id + instance.reference} onBlur={(event) => onReferenceChange(event.target.value)} /></label><label>Instance name<input defaultValue={savedInstance.displayName ?? ""} key={savedInstance.id + String(savedInstance.displayName ?? "")} maxLength={80} disabled={!movable} onBlur={(event) => onDisplayNameChange(event.target.value)} /></label><label>Component<input value={definition.name} readOnly /></label><label>Category<input value={definition.category} readOnly /></label><label>Simulation<input value={definition.simulationSupport} readOnly /></label>{movable && <><label>Symbol color<input aria-label="Component drafting color" type="color" value={effectiveColor ?? "#2272ad"} onChange={(event) => onDraftingColorChange(event.target.value)} /></label><div className="annotation-palette" aria-label="Component color palette">{["#2272ad", "#19324f", "#c62828", "#16814b", "#d27a00", "#7b3fa1"].map((color) => <button key={color} type="button" aria-label={`Set component color ${color}`} title={color} style={{ backgroundColor: color }} onClick={() => onDraftingColorChange(color)} />)}<button type="button" aria-label="Reset component color" title="Restore layer or default color" onClick={() => onDraftingColorChange(undefined)}>↺</button></div><label>Symbol size · percent<input type="number" min="50" max={maxSchematicSymbolSize(instance.definitionId) * 100} step="10" defaultValue={Math.round((instance.size ?? 1) * 100)} key={`${instance.id}:${instance.size ?? 1}`} onBlur={(event) => onSizeChange(event.target.value)} /></label></>}<section className="component-parameters"><strong>Component parameters</strong>{Object.entries(instance.properties).map(([property, value]) => typeof value === "boolean" ? <label className="property-checkbox" key={property}>{formatPropertyLabel(property)}<input type="checkbox" checked={value} disabled={!movable} onChange={(event) => onPropertyChange(property, event.target.checked)} /></label> : definition.symbolId === "user-indicator-lamp" && property === "color" && typeof value === "string" ? <div className="component-color-field" key={property}><label>{formatPropertyLabel(property)}<input key={JSON.stringify([instance.id, property, value])} type={componentPropertyInputType(value)} defaultValue={value} disabled={!movable} onBlur={(event) => { const input = event.currentTarget; if (!onPropertyChange(property, input.value)) input.value = String(value); }} /></label><IndicatorColorPalette value={value} onChange={(color) => onPropertyChange(property, color)} /></div> : genericTopologyChoices(definition.id, property) ? <label key={property} title={definition.id === "generic.iec.plc-digital-io" ? "This four-channel profile has fixed I0, I1, Q0, Q1, and COM terminals." : undefined}>{formatPropertyLabel(property)}<select key={JSON.stringify([instance.id, property, value])} value={String(value)} disabled={!movable || (genericTopologyChoices(definition.id, property)?.length ?? 0) === 1} onChange={(event) => onPropertyChange(property, event.target.value)}>{genericTopologyChoices(definition.id, property)!.map((choice) => <option key={choice} value={choice}>{choice}</option>)}</select></label> : <label key={property}>{formatPropertyLabel(property)}<input key={JSON.stringify([instance.id, property, value])} type={componentPropertyInputType(value)} defaultValue={String(value)} maxLength={property.startsWith("terminalLabel") ? 8 : undefined} disabled={!movable} inputMode={typeof value === "number" ? "decimal" : undefined} onBlur={(event) => { const input = event.currentTarget; if (!onPropertyChange(property, input.value)) input.value = String(value); }} /></label>)}</section>{movable && <CustomComponentData instance={instance} onAdd={onCustomPropertyAdd} onRename={onCustomPropertyRename} onChange={onCustomPropertyChange} onRemove={onCustomPropertyRemove} />}{modelOutput && <section className="model-output"><strong>Live model output</strong><span>{modelOutput.label}</span><b>{modelOutput.value}</b></section>}{!movable && <p className="parameter-note">Reference-model geometry and parameters are fixed so the supported DOL behaviour and displayed circuit stay consistent.</p>}{movable && <><div className="move-grid"><strong>Position · nudge {nudgeStep}</strong><span>X {instance.x} · Y {instance.y} · R {instance.rotation}°</span><button onClick={() => onNudge(0, -1)} aria-label="Move component up">↑</button><button onClick={() => onNudge(-1, 0)} aria-label="Move component left">←</button><button onClick={() => onNudge(1, 0)} aria-label="Move component right">→</button><button onClick={() => onNudge(0, 1)} aria-label="Move component down">↓</button></div><button type="button" onClick={onDuplicate}>Duplicate component</button><button className="rotate-component" onClick={onRotate}>Rotate 90°</button><label>Rotation<select value={instance.rotation} onChange={(event) => onRotationChange(Number(event.target.value) as ComponentInstance["rotation"])}>{[0, 90, 180, 270].map((angle) => <option key={angle} value={angle}>{angle}°</option>)}</select></label><button className="remove-component" onClick={onRemove}>Remove placed component</button></>}<div className="terminals"><strong>Terminal display labels</strong>{(instance.customTerminals ?? definition.terminals).map((terminal, index) => { const fallback = displayTerminalLabel(instance.properties, index, terminal.label); return <span key={terminal.id}>{movable ? <TerminalLabelField instance={instance} terminalId={terminal.id} defaultLabel={fallback} onChange={onTerminalLabelChange} /> : instance.terminalLabels?.[terminal.id] ?? fallback}<small>{terminal.id} · {terminal.kind}</small></span>; })}</div>{movable && isUserSymbolDefinition(instance.definitionId) && <section className="component-parameters"><strong>User symbol terminals</strong><p>Configure connection points for this symbol. Labels, electrical type, and direction are user-defined; simulation behavior is not assigned.</p>{(instance.customTerminals ?? definition.terminals).map((terminal) => <div className="custom-terminal-row" key={terminal.id}><span>{terminal.id.toUpperCase()}</span><select aria-label={`${terminal.id} terminal type`} value={terminal.kind} onChange={(event) => onCustomTerminalChange(terminal.id, { kind: event.target.value as TerminalDefinition["kind"] })}><option value="control">Control</option><option value="power">Power</option><option value="protective-earth">Protective earth</option></select><select aria-label={`${terminal.id} terminal direction`} value={terminal.direction} onChange={(event) => onCustomTerminalChange(terminal.id, { direction: event.target.value as TerminalDefinition["direction"] })}><option value="input">Input</option><option value="output">Output</option><option value="bidirectional">Bidirectional</option></select>{!["t1", "t2"].includes(terminal.id) && <><label>{terminal.id.toUpperCase()} X<input type="number" aria-label={`${terminal.id} terminal X position`} min="-60" max="60" step="4" defaultValue={(instance.customTerminalOffsets?.[terminal.id] ?? controlTerminalOffset(definition.simulationModelId, terminal.id) ?? { x: 0, y: 0 }).x} key={`${instance.id}:${terminal.id}:x:${instance.customTerminalOffsets?.[terminal.id]?.x ?? "default"}`} onBlur={(event) => onCustomTerminalOffsetChange(terminal.id, "x", event.currentTarget)} /></label><label>{terminal.id.toUpperCase()} Y<input type="number" aria-label={`${terminal.id} terminal Y position`} min="-60" max="60" step="4" defaultValue={(instance.customTerminalOffsets?.[terminal.id] ?? controlTerminalOffset(definition.simulationModelId, terminal.id) ?? { x: 0, y: 0 }).y} key={`${instance.id}:${terminal.id}:y:${instance.customTerminalOffsets?.[terminal.id]?.y ?? "default"}`} onBlur={(event) => onCustomTerminalOffsetChange(terminal.id, "y", event.currentTarget)} /></label></>}{(instance.customTerminals?.length ?? definition.terminals.length) > 2 && !["t1", "t2"].includes(terminal.id) && <button type="button" onClick={() => onCustomTerminalRemove(terminal.id)} aria-label={`Remove ${terminal.id}`}>Remove</button>}</div>)}{(instance.customTerminals?.length ?? definition.terminals.length) < 8 && <button type="button" onClick={onCustomTerminalAdd}>Add terminal</button>}</section>}<p>{definition.documentation}</p>{movable && <fieldset className="graphic-geometry"><legend>Position</legend>{(["x", "y"] as const).map((axis) => <label key={axis}>{axis.toUpperCase()} position<input type="number" step="any" key={instance.id + axis + instance[axis]} defaultValue={instance[axis]} onBlur={(event) => { const input = event.currentTarget; input.value = String(onPositionChange(axis, input.value) ?? instance[axis]); }} /></label>)}</fieldset>}{stackCapabilities && <StackControls capabilities={stackCapabilities} onChange={onStackChange} />}</section>;
}

function TerminalLabelField({ instance, terminalId, defaultLabel, onChange }: { instance: ComponentInstance; terminalId: string; defaultLabel: string; onChange: (terminalId: string, label: string) => void }) {
  const current = instance.terminalLabels?.[terminalId] ?? defaultLabel;
  const [draft, setDraft] = useState(current);
  useEffect(() => setDraft(current), [current]);
  return <label className="terminal-label-field">{terminalId}<input aria-label={`Terminal display label ${terminalId}`} maxLength={8} value={draft} onChange={(event) => setDraft(event.target.value)} onBlur={() => { onChange(terminalId, draft); if (!draft.trim()) setDraft(current); }} /></label>;
}

function CustomComponentData({ instance, onAdd, onRename, onChange, onRemove }: { instance: ComponentInstance; onAdd: (name: string, value: string) => boolean; onRename: (previousName: string, name: string) => boolean; onChange: (name: string, value: string) => void; onRemove: (name: string) => void }) {
  const [name, setName] = useState("");
  const [value, setValue] = useState("");
  const fields = instance.customProperties ?? {};
  return <section className="component-parameters custom-component-data">
    <strong>User-defined component data</strong>
    <p>Saved on this component instance; custom data does not affect electrical simulation.</p>
    {Object.entries(fields).map(([fieldName, fieldValue]) => <div className="custom-data-row" key={fieldName}>
      <label>Field name<input aria-label={`${fieldName} field name`} maxLength={40} defaultValue={fieldName} key={`${instance.id}:name:${fieldName}`} onBlur={(event) => { if (event.target.value !== fieldName && !onRename(fieldName, event.target.value)) event.target.value = fieldName; }} /></label>
      <label>Value<input aria-label={`${fieldName} custom value`} maxLength={240} defaultValue={fieldValue} key={`${instance.id}:${fieldName}:${fieldValue}`} onBlur={(event) => { if (event.target.value !== fieldValue) onChange(fieldName, event.target.value); }} /></label>
      <button type="button" aria-label={`Remove custom field ${fieldName}`} onClick={() => onRemove(fieldName)}>Remove</button>
    </div>)}
    {Object.keys(fields).length < 20 && <>
      <label>Field name<input aria-label="New custom field name" maxLength={40} value={name} onChange={(event) => setName(event.target.value)} /></label>
      <label>Value<input aria-label="New custom field value" maxLength={240} value={value} onChange={(event) => setValue(event.target.value)} /></label>
      <button type="button" disabled={!name.trim()} onClick={() => { if (onAdd(name, value)) { setName(""); setValue(""); } }}>Add custom field</button>
    </>}
  </section>;
}

function formatPropertyLabel(property: string) {
  if (property === "dc") return "DC supply (clear for AC)";
  return property.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, (character) => character.toUpperCase());
}

function isValidCustomFieldName(name: string) {
  return name.length > 0 && name.length <= 40 && !["__proto__", "constructor", "prototype"].includes(name.toLowerCase());
}

function CableCoreFields({ assignment, onChange }: { assignment: ProjectContinuation["cableCore"]; onChange: (assignment: NonNullable<ProjectContinuation["cableCore"]> | null) => string | void }) {
  const [cableId, setCableId] = useState(assignment?.cableId ?? "");
  const [coreId, setCoreId] = useState(assignment?.coreId ?? "");
  const [error, setError] = useState<string>();
  return <form className="properties-form" aria-label="Cable core assignment" onSubmit={(event) => {
    event.preventDefault();
    const next = { cableId: cableId.trim(), coreId: coreId.trim() };
    const reason = onChange(next);
    setError(reason || undefined);
    if (!reason) {
      setCableId(next.cableId);
      setCoreId(next.coreId);
    }
  }}>
    <label>Cable ID<input value={cableId} maxLength={64} onChange={(event) => { setCableId(event.currentTarget.value); setError(undefined); }} /></label>
    <label>Core ID<input value={coreId} maxLength={64} onChange={(event) => { setCoreId(event.currentTarget.value); setError(undefined); }} /></label>
    <button type="submit">Assign cable core</button>
    {assignment && <button type="button" onClick={() => setError(onChange(null) || undefined)}>Clear cable core</button>}
    {error && <p role="alert">{error}</p>}
  </form>;
}

function ContinuationProperties({ continuation, sheets, onLabelChange, onColorChange, onCableCoreChange, onRemove }: { continuation: ProjectContinuation; sheets: CircuitSheet[]; onLabelChange: (label: string) => void; onColorChange: (color: string) => void; onCableCoreChange: (assignment: NonNullable<ProjectContinuation["cableCore"]> | null) => string | void; onRemove: () => void }) {
  const [labelDraft, setLabelDraft] = useState(continuation.label);
  useEffect(() => setLabelDraft(continuation.label), [continuation.id, continuation.label]);
  return <section className="properties-form continuation-properties" aria-label="Project continuation properties">
    <strong>Cross-sheet net</strong>
    <label>Net label<input value={labelDraft} maxLength={64} onChange={(event) => setLabelDraft(event.currentTarget.value)} onBlur={() => { const label = labelDraft.trim(); if (label) { setLabelDraft(label); onLabelChange(label); } else setLabelDraft(continuation.label); }} /></label>
    <label>Conductor color<input aria-label="Conductor color" type="color" value={continuation.conductorColor} onChange={(event) => onColorChange(event.currentTarget.value)} /></label>
    <CableCoreFields key={JSON.stringify([continuation.id, continuation.cableCore])} assignment={continuation.cableCore} onChange={onCableCoreChange} />
    <div className="continuation-points"><strong>Connected terminals</strong><ol>{continuation.points.map((point) => {
      const sheet = sheets.find((item) => item.id === point.sheetId);
      const sheetNumber = sheets.findIndex((item) => item.id === point.sheetId) + 1;
      const component = sheet?.document.components.find((item) => item.id === point.endpoint.componentId);
      const definition = component && catalogById.get(component.definitionId);
      const terminal = (component?.customTerminals ?? definition?.terminals)?.find((item) => item.id === point.endpoint.terminalId);
      return <li key={point.sheetId + point.endpoint.componentId + point.endpoint.terminalId}>Sheet {sheetNumber} · {point.gridReference} · {component?.reference ?? point.endpoint.componentId}.{terminal?.label ?? point.endpoint.terminalId}</li>;
    })}</ol></div>
    <button type="button" className="danger" onClick={onRemove}>Remove continuation</button>
  </section>;
}

function WireProperties({ wire, effectiveColor, onNetNameChange, onColorChange, onReconnect, onRemove, routeEditable, routeEditing, routeResetAvailable, onRouteEditToggle, onRoutePointAdd, onRouteReset }: { wire: Wire; effectiveColor?: string; onNetNameChange: (netName: string) => void; onColorChange: (color: string | undefined) => void; onReconnect: (side: "from" | "to") => void; onRemove: () => void; routeEditable: boolean; routeEditing: boolean; routeResetAvailable: boolean; onRouteEditToggle: () => void; onRoutePointAdd: () => void; onRouteReset: () => void }) {
  const palette = ["#68788b", "#d5242a", "#d39700", "#59708f", "#167a52", "#1565c0", "#7b3fa1"];
  return <section className="properties-form wire-properties"><label>Net name<input defaultValue={wire.netName ?? wire.id} key={wire.id + (wire.netName ?? "")} onBlur={(event) => onNetNameChange(event.target.value)} /></label><label>Wire color<input aria-label="Wire color" type="color" value={effectiveColor ?? "#68788b"} onChange={(event) => onColorChange(event.target.value)} /></label><div className="annotation-palette" aria-label="Wire color palette">{palette.map((color) => <button key={color} type="button" aria-label={`Set wire color ${color}`} title={color} style={{ backgroundColor: color }} onClick={() => onColorChange(color)} />)}<button type="button" aria-label="Reset wire color" title="Restore layer or default color" onClick={() => onColorChange(undefined)}>↺</button></div><label>From terminal<input value={`${wire.from.componentId}.${wire.from.terminalId}`} readOnly /></label><label>To terminal<input value={`${wire.to.componentId}.${wire.to.terminalId}`} readOnly /></label><p>Wire color controls drafting appearance. Reconnecting either endpoint recalculates the orthogonal path.</p>{routeEditable && <><strong>Orthogonal route</strong><button type="button" onClick={onRouteEditToggle}>{routeEditing ? "Stop editing route" : "Edit route points"}</button><button type="button" onClick={onRoutePointAdd}>Add route point</button>{routeResetAvailable && <button type="button" onClick={onRouteReset}>Reset to automatic route</button>}<p>Click the wire to add a point. Drag a route handle or use arrow keys to change the path; right-click or press Delete to remove a point.</p></>}{wire.branchOfWireId && <p>Branch route follows its parent wire. Edit the parent route to reposition this attachment.</p>}<button className="reconnect-wire" onClick={() => onReconnect("to")}>Reconnect target terminal</button><button className="reconnect-wire" onClick={() => onReconnect("from")}>Reconnect source terminal</button><button className="remove-component" onClick={onRemove}>Delete wire</button></section>;
}

function AnnotationProperties({ annotation, onChange, onRemove }: { annotation: SchematicAnnotation; onChange: (patch: Partial<Pick<SchematicAnnotation, "text" | "color" | "fontSize" | "rotation" | "textAnchor" | "fontWeight" | "lineSpacing" | "fontStyle" | "backgroundColor">>) => void; onRemove: () => void }) {
  const palette = ["#19324f", "#c62828", "#16814b", "#1565c0", "#d27a00", "#7b3fa1"];
  return <section className="properties-form annotation-properties" aria-label="Text annotation properties">
    <label>Text<textarea defaultValue={annotation.text} key={`${annotation.id}:${annotation.text}`} maxLength={500} rows={4} onBlur={(event) => onChange({ text: event.target.value })} /></label>
    <label>Text size · SVG units<input type="number" min={8} max={48} step={1} defaultValue={annotation.fontSize ?? 18} key={`${annotation.id}:size:${annotation.fontSize ?? 18}`} onBlur={(event) => onChange({ fontSize: Number(event.target.value) })} /></label>
    <label>Rotation · degrees<input type="number" min={0} max={359} step={1} defaultValue={annotation.rotation ?? 0} key={`${annotation.id}:rotation:${annotation.rotation ?? 0}`} onBlur={(event) => onChange({ rotation: Number(event.target.value) })} /></label>
    <label>Text alignment<select aria-label="Text alignment" value={annotation.textAnchor ?? "start"} onChange={(event) => onChange({ textAnchor: event.target.value as SchematicAnnotation["textAnchor"] })}><option value="start">Left</option><option value="middle">Center</option><option value="end">Right</option></select></label>
    <label>Text weight<select aria-label="Text weight" value={annotation.fontWeight ?? 600} onChange={(event) => onChange({ fontWeight: Number(event.target.value) as SchematicAnnotation["fontWeight"] })}><option value={400}>Standard</option><option value={600}>Semi-bold</option><option value={700}>Bold</option></select></label>
    <label>Line spacing · multiplier<input type="number" min={1} max={3} step={0.1} defaultValue={annotation.lineSpacing ?? 1.2} key={`${annotation.id}:line-spacing:${annotation.lineSpacing ?? 1.2}`} onBlur={(event) => onChange({ lineSpacing: Number(event.target.value) })} /></label>
    <label>Text style<select aria-label="Text style" value={annotation.fontStyle ?? "normal"} onChange={(event) => onChange({ fontStyle: event.target.value as SchematicAnnotation["fontStyle"] })}><option value="normal">Normal</option><option value="italic">Italic</option></select></label>
    <label>Color<input type="color" value={annotation.color} onChange={(event) => onChange({ color: event.target.value })} /></label>
    <div className="annotation-palette" aria-label="Text color palette">{palette.map((color) => <button key={color} type="button" aria-label={`Set text color ${color}`} title={color} style={{ backgroundColor: color }} onClick={() => onChange({ color })} />)}</div>
    <label>Background color<input type="color" value={annotation.backgroundColor ?? "#ffffff"} aria-label="Annotation background color" onChange={(event) => onChange({ backgroundColor: event.target.value })} /></label>
    <div className="annotation-palette" aria-label="Text background palette">{["#ffffff", "#fff2cc", "#ffe0b2", "#d9ead3", "#cfe2f3", "#ead1dc"].map((color) => <button key={color} type="button" aria-label={`Set annotation background ${color}`} title={color} style={{ backgroundColor: color }} onClick={() => onChange({ backgroundColor: color })} />)}<button type="button" aria-label="Clear annotation background" title="No fill" onClick={() => onChange({ backgroundColor: undefined })}>×</button></div>
    <p>Background stays transparent until a color is selected.</p>
    <p>Position · X {annotation.x} · Y {annotation.y}. Drag the text on the sheet to move it.</p>
    <button className="remove-component" onClick={onRemove}>Remove text annotation</button>
  </section>;
}

function ComponentReplacementForm({ project, sheet, instance, definitionId, onCancel, onApply }: {
  project: ElectricalProject; sheet: ElectricalProject["sheets"][number]; instance: ComponentInstance; definitionId: string;
  onCancel: () => void; onApply: (mapping: ReadonlyMap<string, string>) => string | undefined;
}) {
  const [error, setError] = useState("");
  const [destinations, setDestinations] = useState<ReadonlyMap<string, string>>(() => new Map());
  const sourceByDestination = new Map([...destinations].map(([source, destination]) => [destination, source]));
  const target = catalogById.get(definitionId)!;
  const connected = connectedComponentTerminals(project, sheet, instance.id);
  const original = (instance.customTerminals ?? catalogById.get(instance.definitionId)?.terminals ?? []).filter(pin => connected.has(pin.id));
  const unavailable = [
    ...[...connected].filter(id => !original.some(pin => pin.id === id)),
    ...original.filter(pin => !target.terminals.some(next => next.kind === pin.kind))
      .map(pin => instance.terminalLabels?.[pin.id] ?? pin.label),
  ];
  const shortages = [...new Set(original.map(pin => pin.kind))].flatMap(kind => {
    const required = original.filter(pin => pin.kind === kind).length;
    const available = target.terminals.filter(pin => pin.kind === kind).length;
    return available > 0 && available < required ? [`${kind}: ${required} needed, ${available} available`] : [];
  });
  return <form className="properties-form" aria-label="Component replacement" onSubmit={event => {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setError(onApply(new Map(original.map(pin => [pin.id, String(fields.get(pin.id) ?? "")]))) ?? "");
  }}>
    <strong>Replace {instance.reference} with {target.name}</strong>
    {original.map(pin => <label key={pin.id}>Destination for {instance.terminalLabels?.[pin.id] ?? pin.label}
      <select name={pin.id} defaultValue="" required onChange={event => {
        const value = event.currentTarget.value;
        setDestinations(current => new Map(current).set(pin.id, value));
        setError("");
      }}>
        <option value="">Choose a terminal</option>
        {target.terminals.filter(next => next.kind === pin.kind).map(next => <option key={next.id} value={next.id} disabled={sourceByDestination.has(next.id) && sourceByDestination.get(next.id) !== pin.id}>{next.label} · {next.id}</option>)}
      </select>
    </label>)}
    {unavailable.length > 0 && <p role="alert">No compatible destination for {unavailable.join(", ")}. Choose a different replacement component.</p>}
    {error && <p role="alert">{error}</p>}
    {shortages.length > 0 && <p role="alert">The replacement needs a distinct destination for each connected terminal. {shortages.join("; ")}.</p>}
    <button type="submit" disabled={unavailable.length > 0 || shortages.length > 0}>Apply component replacement</button>
    <button type="button" onClick={onCancel}>Cancel replacement</button>
  </form>;
}

function GraphicDeviceProperties({ graphic, millimetres, sheets, onChange, onNavigate, onGeometryChange, onAddMountingMarks, onApplyProfile, onMarkReviewed }: {
  graphic: SchematicGraphic;
  millimetres: boolean;
  sheets: ElectricalProject["sheets"];
  onChange: (link: SchematicGraphic["deviceLink"]) => void;
  onNavigate: (link: NonNullable<SchematicGraphic["deviceLink"]>) => void;
  onGeometryChange: (x1: number, y1: number, x2: number, y2: number) => void;
  onAddMountingMarks: (marks: SchematicGraphic[]) => void;
  onApplyProfile: (points: SchematicGraphicPoint[]) => void;
  onMarkReviewed: () => void;
}) {
  const devices = sheets.flatMap(sheet => sheet.document.components.map(component => ({
    link: { sheetId: sheet.id, componentId: component.id },
    definitionId: component.definitionId,
    name: sheet.name + " · " + component.reference + " · " + (catalogById.get(component.definitionId)?.name ?? component.definitionId),
  })));
  const key = (link: SchematicGraphic["deviceLink"]) => link ? JSON.stringify([link.sheetId, link.componentId]) : "";
  const current = key(graphic.deviceLink);
  const linked = devices.find(device => key(device.link) === current);
  const envelope = millimetres && linked && graphic.kind === "rectangle" ? deviceEnvelope(linked.definitionId) : undefined;
  const valvePlan = millimetres && linked && graphic.kind === "rectangle" ? valvePlanEnvelope(linked.definitionId) : undefined;
  const topBores = envelope?.topBores && Math.abs(Math.abs(graphic.x2 - graphic.x1) - envelope.widthMm) < 1e-8 &&
    Math.abs(Math.abs(graphic.y2 - graphic.y1) - envelope.depthMm) < 1e-8 ? envelope.topBores : undefined;
  const roundDevice = millimetres && linked ? roundDeviceFace(linked.definitionId) : undefined;
  const roundFace = graphic.kind === "ellipse" ? roundDevice : undefined;
  const mounting = roundFace?.mounting;
  const side = graphic.kind === "rectangle" || graphic.kind === "polygon" ? roundDevice?.side : undefined;
  const hasRoundOutline = roundFace && Math.abs(Math.abs(graphic.x2 - graphic.x1) - roundFace.diameterMm) < 1e-8 &&
    Math.abs(Math.abs(graphic.y2 - graphic.y1) - roundFace.diameterMm) < 1e-8;
  const applyEnvelope = (horizontalMm: number, verticalMm: number) => {
    const x = (graphic.x1 + graphic.x2) / 2;
    const y = (graphic.y1 + graphic.y2) / 2;
    onGeometryChange(x - horizontalMm / 2, y - verticalMm / 2, x + horizontalMm / 2, y + verticalMm / 2);
  };
  return <fieldset className="graphic-geometry graphic-device-properties">
    <legend>Device footprint</legend>
    <label>Schematic device<select value={current} title={linked?.name} onChange={event => onChange(devices.find(device => key(device.link) === event.target.value)?.link)}>
      <option value="">Unlinked</option>
      {current && !linked && <option value={current}>Unresolved device link</option>}
      {devices.map(device => <option key={key(device.link)} value={key(device.link)}>{device.name}</option>)}
    </select></label>
    {linked && <button type="button" onClick={() => onNavigate(linked.link)}>Go to schematic device</button>}
    {linked && graphic.footprintReviewRequired && <>
      <p role="status">Footprint review required. Check the outline dimensions and mounting features against the linked device.</p>
      <button type="button" onClick={onMarkReviewed}>Mark footprint reviewed</button>
    </>}
    {valvePlan && <>
      <a href={valvePlan.sourceUrl} target="_blank" rel="noreferrer">Festo valve dimensions</a>
      <p>Nominal plan envelope {valvePlan.lengthMm} × {valvePlan.widthMm} mm. Allow separately for fittings, cable clearance and the manifold.</p>
      <button type="button" onClick={() => applyEnvelope(valvePlan.lengthMm, valvePlan.widthMm)}>Apply valve plan envelope</button>
    </>}
    {roundFace && <>
      <a href={roundFace.sourceUrl} target="_blank" rel="noreferrer">Manufacturer dimensions · Ø{roundFace.diameterMm} mm</a>
      {roundFace.note && <p>{roundFace.note}</p>}
      {mounting && <p>{mounting.holeCount} × {mounting.thread} threads, {mounting.threadDepthMm} mm deep, equally spaced on a Ø{mounting.pitchDiameterMm} mm pitch circle.</p>}
      <button type="button" onClick={() => applyEnvelope(roundFace.diameterMm, roundFace.diameterMm)}>Apply circular front outline</button>
      {hasRoundOutline && mounting && <button type="button" onClick={() => onAddMountingMarks(circularMountingMarks(graphic,
        mounting.pitchDiameterMm, mounting.nominalThreadDiameterMm, mounting.holeCount, mounting.thread))}>Draw nominal mounting marks (first at top)</button>}
    </>}
    {side && roundDevice && <>
      <a href={roundDevice.sourceUrl} target="_blank" rel="noreferrer">Manufacturer side drawing</a>
      <p>Nominal housing {side.bodyLengthMm} × Ø{roundDevice.diameterMm} mm, pilot {side.pilotLengthMm} × Ø{side.pilotDiameterMm} mm, exposed shaft {side.exposedShaftLengthMm} × Ø{side.shaftDiameterMm} mm. Cable exit and shaft flat omitted.</p>
      <button type="button" onClick={() => {
        const length = side.exposedShaftLengthMm + side.pilotLengthMm + side.bodyLengthMm;
        const left = (graphic.x1 + graphic.x2 - length) / 2;
        const centreY = (graphic.y1 + graphic.y2) / 2;
        const steps = [
          { start: left, end: left + side.exposedShaftLengthMm, radius: side.shaftDiameterMm / 2 },
          { start: left + side.exposedShaftLengthMm, end: left + length - side.bodyLengthMm, radius: side.pilotDiameterMm / 2 },
          { start: left + length - side.bodyLengthMm, end: left + length, radius: roundDevice.diameterMm / 2 },
        ];
        const top = steps.flatMap(({ start, end, radius }) => [{ x: start, y: centreY - radius }, { x: end, y: centreY - radius }]);
        onApplyProfile([...top, ...top.slice().reverse().map(({ x, y }) => ({ x, y: 2 * centreY - y }))]);
      }}>{graphic.kind === "polygon" ? "Restore nominal encoder side profile" : "Apply encoder side profile"}</button>
    </>}
    {envelope && <>
      <a href={envelope.sourceUrl} target="_blank" rel="noreferrer">Manufacturer dimensions · {envelope.widthMm} × {envelope.heightMm} × {envelope.depthMm} mm</a>
      {envelope.installationClearanceMm && <p>Mounting clearance (mm) · {envelope.installationClearanceMm.above} above, {envelope.installationClearanceMm.below} below{envelope.installationClearanceMm.forward !== undefined && `, ${envelope.installationClearanceMm.forward} forward`}{envelope.installationClearanceMm.lateral !== undefined && `, ${envelope.installationClearanceMm.lateral} lateral`}. The front envelope shows the upper and lower limits. {envelope.installationClearanceMm.note}</p>}
      {envelope.installationClearanceMm?.sourceUrl && <a href={envelope.installationClearanceMm.sourceUrl} target="_blank" rel="noreferrer">Installation clearances source</a>}
      {envelope.topBores ? <>
        <button type="button" onClick={() => applyEnvelope(envelope.widthMm, envelope.depthMm)}>Apply load cell top envelope</button>
        {topBores && <button type="button" onClick={() => {
          const left = Math.min(graphic.x1, graphic.x2);
          const y = (graphic.y1 + graphic.y2) / 2;
          onAddMountingMarks(topBores.map(({ fromLeftMm, diameterMm, name }) => {
            const x = left + fromLeftMm;
            const radius = diameterMm / 2;
            return { id: `graphic-${crypto.randomUUID()}`, name, kind: "ellipse", labelHidden: true,
              x1: x - radius, y1: y - radius, x2: x + radius, y2: y + radius, color: graphic.color, fillColor: null, strokeWidth: 1 };
          }));
        }}>Draw nominal load cell bores</button>}
      </> : <>
        {!roundDevice && <button type="button" onClick={() => applyEnvelope(envelope.widthMm, envelope.heightMm)}>Apply front envelope</button>}
        <button type="button" onClick={() => applyEnvelope(envelope.depthMm, envelope.heightMm)}>Apply side envelope</button>
      </>}
      {envelope.railMountedDepths?.map(({ rail, depthMm }) =>
        <button type="button" key={rail} onClick={() => applyEnvelope(depthMm, envelope.heightMm)}>
          Apply {rail} side envelope ({depthMm} mm)
        </button>)}
    </>}
  </fieldset>;
}

function PanelGraphicDimensions({ graphic, onGeometryChange }: {
  graphic: SchematicGraphic;
  onGeometryChange: (x1: number, y1: number, x2: number, y2: number) => void;
}) {
  const centreX = (graphic.x1 + graphic.x2) / 2;
  const centreY = (graphic.y1 + graphic.y2) / 2;
  const width = Math.abs(graphic.x2 - graphic.x1);
  const height = Math.abs(graphic.y2 - graphic.y1);
  const length = Math.hypot(width, height);
  const heading = (Math.atan2(graphic.y2 - graphic.y1, graphic.x2 - graphic.x1) * 180 / Math.PI + 360) % 360;
  const fields = { "Centre X": centreX, "Centre Y": centreY, Width: width, Height: height, Length: length };
  const update = (name: keyof typeof fields | "Diameter" | "Angle", value: number) => {
    if (name === "Length" || name === "Angle") {
      const angle = name === "Angle" ? (value % 360) * Math.PI / 180 : Math.atan2(graphic.y2 - graphic.y1, graphic.x2 - graphic.x1);
      const span = name === "Length" ? value : length;
      onGeometryChange(graphic.x1, graphic.y1, graphic.x1 + Math.cos(angle) * span, graphic.y1 + Math.sin(angle) * span);
      return;
    }
    const nextX = name === "Centre X" ? value : centreX;
    const nextY = name === "Centre Y" ? value : centreY;
    const nextWidth = name === "Width" || name === "Diameter" ? value : width;
    const nextHeight = name === "Height" || name === "Diameter" ? value : height;
    onGeometryChange(nextX - nextWidth / 2, nextY - nextHeight / 2, nextX + nextWidth / 2, nextY + nextHeight / 2);
  };
  const field = (name: keyof typeof fields | "Diameter" | "Angle", value: number | undefined) => {
    const display = value === undefined ? "" : Number(value.toFixed(8));
    return <label key={name}>{name} {name === "Angle" ? "(° clockwise)" : "(mm)"}
      <input type="number" step="any" key={graphic.id + ":" + name + ":" + value} defaultValue={display}
        min={name === "Angle" || name.startsWith("Centre") ? undefined : 0.1} onBlur={event => {
          const input = event.currentTarget;
          if (!input.value || !input.validity.valid) { input.value = String(display); return; }
          if (input.valueAsNumber !== display) update(name, input.valueAsNumber);
        }} />
    </label>;
  };
  return <fieldset className="graphic-geometry"><legend>Panel geometry</legend>
    {graphic.kind === "line" ? <>{field("Length", length)}{field("Angle", heading)}</> : (["Centre X", "Centre Y", "Width", "Height"] as const).map(name => field(name, fields[name]))}
    {graphic.kind === "ellipse" && field("Diameter", Math.abs(width - height) < 1e-8 ? width : undefined)}
    {graphic.kind === "polygon" && <p>Changing the width or height scales the profile on that axis.</p>}
  </fieldset>;
}

function GraphicProperties({ graphic, millimetres, deviceSheets, onAddMountingMarks, onApplyProfile, onDeviceNavigate, selectionCount, stackCapabilities, onStackChange, onChange, onGeometryChange, onDuplicate, onRemove, onMakeComponent }: { graphic: SchematicGraphic; millimetres: boolean; deviceSheets: ElectricalProject["sheets"]; onAddMountingMarks: (marks: SchematicGraphic[]) => void; onApplyProfile: (points: SchematicGraphicPoint[]) => void; onDeviceNavigate: (link: NonNullable<SchematicGraphic["deviceLink"]>) => void; selectionCount: number; stackCapabilities: GraphicStackCapabilities; onStackChange: (order: GraphicStackOrder) => void; onChange: (patch: Partial<Pick<SchematicGraphic, "name" | "color" | "fillColor" | "strokeWidth" | "deviceLink" | "labelHidden" | "footprintReviewRequired" | "panelCutout" | "panelBoundary">>) => void; onGeometryChange: (x1: number, y1: number, x2: number, y2: number) => void; onDuplicate: () => void; onRemove: () => void; onMakeComponent: () => void }) {
  const palette = ["#1565c0", "#19324f", "#c62828", "#16814b", "#d27a00", "#7b3fa1"];
  return <section className="properties-form graphic-properties" aria-label="Drawing graphic properties">
    {(millimetres || graphic.deviceLink) && <GraphicDeviceProperties graphic={graphic} millimetres={millimetres} sheets={deviceSheets} onChange={deviceLink => onChange({ deviceLink })} onNavigate={onDeviceNavigate} onGeometryChange={onGeometryChange} onAddMountingMarks={onAddMountingMarks} onApplyProfile={onApplyProfile} onMarkReviewed={() => onChange({ footprintReviewRequired: false })} />}
    <label>Name / tag<input defaultValue={graphic.name} key={`${graphic.id}:${graphic.name}`} maxLength={80} onBlur={(event) => onChange({ name: event.target.value })} /></label>
    <label><input type="checkbox" checked={!graphic.labelHidden} onChange={event => onChange({ labelHidden: !event.target.checked })} /> Show canvas label</label>
    {millimetres && (graphic.kind === "line" || graphic.kind === "rectangle" || graphic.kind === "ellipse" || graphic.kind === "polygon") && <PanelGraphicDimensions graphic={graphic} onGeometryChange={onGeometryChange} />}
    {millimetres && graphic.points && (graphic.kind === "polyline" || graphic.kind === "polygon") && <label>
      {graphic.kind === "polygon" ? "Perimeter (mm)" : "Path length (mm)"}
      <input readOnly value={Number(graphicPathLength(graphic.points, graphic.kind === "polygon").toFixed(4))} />
    </label>}
    {millimetres && (graphic.kind === "rectangle" || graphic.kind === "ellipse" || graphic.kind === "polygon") && <label>
      <input type="checkbox" checked={graphic.panelCutout === true} onChange={event => onChange({ panelCutout: event.target.checked })} /> Panel cutout
    </label>}
    {millimetres && graphic.kind === "rectangle" && <label>
      <input type="checkbox" checked={graphic.panelBoundary === true} onChange={event => onChange({ panelBoundary: event.target.checked })} /> Panel boundary
    </label>}
    {!graphic.points && <fieldset className="graphic-geometry"><legend>Exact geometry</legend>{(["x1", "y1", "x2", "y2"] as const).map((key) => <label key={key}>{key.toUpperCase()}<input type="number" step="1" defaultValue={graphic[key]} key={`${graphic.id}:${key}:${graphic[key]}`} onBlur={(event) => { if (!event.currentTarget.value.trim()) return; const value = Number(event.currentTarget.value); if (!Number.isFinite(value)) return; const next = { x1: graphic.x1, y1: graphic.y1, x2: graphic.x2, y2: graphic.y2, [key]: value }; onGeometryChange(next.x1, next.y1, next.x2, next.y2); }} /></label>)}</fieldset>}
    <label>Color<input type="color" value={graphic.color} onChange={(event) => onChange({ color: event.target.value })} /></label>
    <div className="annotation-palette" aria-label="Graphic color palette">{palette.map((color) => <button key={color} type="button" aria-label={`Set graphic color ${color}`} title={color} style={{ backgroundColor: color }} onClick={() => onChange({ color })} />)}</div>
    {(graphic.kind === "rectangle" || graphic.kind === "ellipse" || graphic.kind === "polygon") && <>
      <label>Fill color<input type="color" value={graphic.fillColor ?? "#ffffff"} onChange={(event) => onChange({ fillColor: event.target.value })} /></label>
      <div className="annotation-palette" aria-label="Graphic fill palette"><button type="button" aria-label="Set graphic fill to none" title="No fill" onClick={() => onChange({ fillColor: null })}>∅</button>{palette.map((color) => <button key={color} type="button" aria-label={`Set graphic fill ${color}`} title={color} style={{ backgroundColor: color }} onClick={() => onChange({ fillColor: color })} />)}</div>
    </>}
    <label>Stroke width · units<input type="number" min="1" max="12" step="1" defaultValue={graphic.strokeWidth} key={`${graphic.id}:${graphic.strokeWidth}`} onBlur={(event) => onChange({ strokeWidth: Number(event.target.value) })} /></label>
    <p>{graphic.kind[0].toUpperCase() + graphic.kind.slice(1)} · drafting geometry; it does not connect electrical terminals. {graphic.points ? "Double-click an edge to insert a vertex; drag vertices to reshape and right-click a handle to remove it." : "Drag the shape to move it."}</p>
    {selectionCount > 1 && <p>{selectionCount} graphics selected. Drag a selected shape or use the arrow keys on the canvas to move them together. Properties edit the active graphic.</p>}
    {selectionCount === 1 && <p>Shift-click to select more graphics for moving or symbol conversion.</p>}
    <StackControls capabilities={stackCapabilities} onChange={onStackChange} groupHint={selectionCount > 1 ? "Moves the selected shapes together." : undefined} />
    <button type="button" onClick={onMakeComponent}>{selectionCount > 1 ? `Make symbol from ${selectionCount} graphics` : "Make component symbol"}</button>
    <button type="button" onClick={onDuplicate}>Duplicate drawing graphic</button>
    <button className="remove-component" onClick={onRemove}>Remove drawing graphic</button>
  </section>;
}

function StackControls({ capabilities, onChange, groupHint }: { capabilities: GraphicStackCapabilities; onChange: (order: GraphicStackOrder) => void; groupHint?: string }) {
  return <fieldset className="graphic-geometry graphic-stack-controls"><legend>Drafting order</legend>{groupHint && <small>{groupHint}</small>}
    <button type="button" disabled={!capabilities.back} onClick={() => onChange("back")}>Send to back</button>
    <button type="button" disabled={!capabilities.backward} onClick={() => onChange("backward")}>Lower one step</button>
    <button type="button" disabled={!capabilities.forward} onClick={() => onChange("forward")}>Raise one step</button>
    <button type="button" disabled={!capabilities.front} onClick={() => onChange("front")}>Bring to front</button>
  </fieldset>;
}

function ProjectReports({ projectName, sheetName, sheetReport, projectReport, simulationReportFor, onExport, onClose }: { projectName: string; sheetName: string; sheetReport: ProjectReport; projectReport: ProjectReport; simulationReportFor: (scope: "sheet" | "project") => ReturnType<typeof simulationResultsTable>; onExport: (section: ReportSection, scope: "sheet" | "project") => void; onClose: () => void }) {
  const [scope, setScope] = useState<"sheet" | "project">("sheet");
  const report = scope === "project" ? projectReport : sheetReport;
  const projectScope = scope === "project";
  return <section className="report-panel" aria-label="Engineering reports">
    <div className="report-heading">
      <div><strong>Engineering reports</strong><span>{projectScope ? projectName : sheetName}</span></div>
      <div className="report-actions">
        <button type="button" aria-pressed={!projectScope} onClick={() => setScope("sheet")}>Active sheet</button>
        <button type="button" aria-pressed={projectScope} onClick={() => setScope("project")}>Entire project</button>
        <button onClick={() => onExport("bom", scope)}>Export BOM CSV</button>
        <button onClick={() => onExport("wires", scope)}>Export wires CSV</button>
        <button onClick={() => onExport("terminals", scope)}>Export terminals CSV</button>
        {projectScope && <button onClick={() => onExport("cables", "project")}>Export cable schedule CSV</button>}
        {report.cutouts.length > 0 && <button onClick={() => onExport("cutouts", scope)}>Export cutout schedule CSV</button>}
        <button onClick={() => onExport("validation", scope)}>Export validation CSV</button>
        <button onClick={() => onExport("simulation", scope)}>Export simulation CSV</button>
        <button onClick={onClose}>Close reports</button>
      </div>
    </div>
    <div className="report-grid">
      <ReportTable title="Bill of materials" headers={["Component", "Category", "Qty", "References"]} rows={report.bom.map((line) => [line.component, line.category, String(line.quantity), line.references.join(", ")])} />
      <ReportTable title="Wire list" {...wireReportTable(report)} />
      {projectScope && <ReportTable title="Cable schedule" {...cableScheduleTable(report)} />}
      {report.cutouts.length > 0 && <ReportTable title="Panel cutout schedule" {...panelCutoutTable(report)} />}
      <ReportTable title="Electrical validation" emptyMessage="No topology findings in this scope." {...electricalValidationTable(report)} />
      <ReportTable title="Simulation results" emptyMessage="No placed model results in this scope." {...simulationReportFor(scope)} />
      <ReportTable title="Terminal list" headers={projectScope ? ["Sheet", "Reference", "Terminal", "Kind", "Direction"] : ["Reference", "Terminal", "Kind", "Direction"]} rows={report.terminals.map((line) => projectScope ? [line.sheet ?? "", line.reference, line.terminal, line.kind, line.direction] : [line.reference, line.terminal, line.kind, line.direction])} />
    </div>
  </section>;
}

function ReportTable({ title, headers, rows, emptyMessage = "No entries in this scope." }: { title: string; headers: string[]; rows: string[][]; emptyMessage?: string }) {
  return <section className="report-table-section"><strong>{title}</strong><div className="report-table-wrap"><table><thead><tr>{headers.map((header) => <th key={header}>{header}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row, index) => <tr key={`${title}-${index}`}>{row.map((cell, cellIndex) => <td key={`${index}-${cellIndex}`}>{cell}</td>)}</tr>) : <tr><td colSpan={headers.length}>{emptyMessage}</td></tr>}</tbody></table></div></section>;
}
