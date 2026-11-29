import { catalogById } from "../catalog/dolCatalog";
import { supportsGridBreakerLayout } from "../catalog/numberedBreakerPoles";
import { validateCircuit } from "../electrical/topology";
import { validateProjectContinuations } from "./projectContinuations";
import { maxSchematicSymbolSize } from "../cad/componentGeometry";
import { genericTopologyChoices, genericTopologyTerminalsForChange } from "../cad/componentTopology";
import { endpointKey, terminalAnchorGridReference, terminalAnchorIndex } from "../cad/terminalAnchors";
import { draftingLineTypes, MAX_DRAFTING_LAYERS, validLineWeight } from "../cad/draftingLayers";
import type { DraftingStyle, DraftingLayer } from "../types/electrical";
import type { ComponentInstance, CircuitDocument, CircuitSheet, ElectricalProject, SchematicAnnotation, SchematicGraphic, SchematicGraphicPoint, TerminalDefinition, TerminalEndpoint, ProjectContinuation, ProjectContinuationRole, UserSymbolGraphic, Wire } from "../types/electrical";
import { MAX_PROJECT_SHEETS } from "./projectLimits";
import { MAX_DRAWING_GUIDES } from "../cad/drawingGuides";
import { validPrintLayout, type PrintLayout } from "../cad/printLayout";
import { validDrawingGrid, type DrawingGrid } from "../cad/drawingGrid";
import { graphicPathLength, hasNoncollinearVertices, polygonHasArea } from "../cad/graphicPath";
import type { DrawingGuide } from "../types/electrical";

const projectSchemaVersion = 1;

export function encodeProject(project: ElectricalProject) {
  return { ...project, schemaVersion: projectSchemaVersion };
}

export function parseProjectJson(text: string): ElectricalProject {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new Error("The selected file is not valid JSON.");
  }
  const root = object(value, "The selected file must contain a project object.");
  if (root.schemaVersion !== undefined && root.schemaVersion !== projectSchemaVersion) {
    throw new Error("Unsupported project schema version. Open the file in a compatible version of AdigunElectroCAD.");
  }
  const sheetsValue = array(root.sheets, "The project must contain at least one sheet.");
  if (sheetsValue.length === 0 || sheetsValue.length > MAX_PROJECT_SHEETS) throw new Error(`A project must contain between 1 and ${MAX_PROJECT_SHEETS} sheets.`);
  const project: ElectricalProject = {
    id: textValue(root.id, "project id", 96),
    name: textValue(root.name, "project name", 80),
    description: textValue(root.description, "project description", 400),
    revision: integer(root.revision, "project revision"),
    sheets: sheetsValue.map(parseSheet),
    ...(root.continuations === undefined ? {} : { continuations: array(root.continuations, "Project continuations must be an array.").map(parseProjectContinuation) }),
  };
  if (project.continuations && project.continuations.length > 5000) throw new Error("A project cannot contain more than 5000 cross-sheet continuations.");
  if (new Set(project.sheets.map((sheet) => sheet.id)).size !== project.sheets.length) throw new Error("Every sheet must have a unique sheet id.");
  if (project.continuations) {
    const sheetsById = new Map(project.sheets.map(sheet => [sheet.id, sheet]));
    const anchorsBySheet = new Map<string, ReturnType<typeof terminalAnchorIndex>>();
    project.continuations = project.continuations.map((continuation) => ({
      ...continuation,
      points: continuation.points.map((point) => {
        const sheet = sheetsById.get(point.sheetId);
        if (!sheet) return point;
        let anchors = anchorsBySheet.get(sheet.id);
        if (!anchors) {
          anchors = terminalAnchorIndex(sheet.document);
          anchorsBySheet.set(sheet.id, anchors);
        }
        const anchor = anchors.get(endpointKey(point.endpoint));
        return { ...point, gridReference: anchor ? terminalAnchorGridReference(anchor) : "A1" };
      }),
    }));
  }
  const continuationIssues = validateProjectContinuations(project);
  if (continuationIssues.length) throw new Error(continuationIssues[0]);
  return project;
}


function parseProjectContinuation(value: unknown): ProjectContinuation {
  const continuation = object(value, "Project continuation is invalid.");
  const points = array(continuation.points, "Project continuation points are invalid.");
  if (points.length < 2 || points.length > MAX_PROJECT_SHEETS) throw new Error("A project continuation must reference between 2 and 100 sheet points.");
  const conductorColor = textValue(continuation.conductorColor, "continuation conductor color", 7);
  if (!/^#[0-9a-f]{6}$/i.test(conductorColor)) throw new Error("Continuation conductor color must be a six-digit hex color.");
  const cableCore = continuation.cableCore === undefined ? undefined : object(continuation.cableCore, "Continuation cable core is invalid.");
  return {
    id: textValue(continuation.id, "continuation id", 120),
    label: textValue(continuation.label, "continuation label", 40),
    conductorColor,
    ...(cableCore && { cableCore: {
      cableId: textValue(cableCore.cableId, "continuation cable id", 64),
      coreId: textValue(cableCore.coreId, "continuation core id", 64),
    } }),
    points: points.map((value, index) => {
      const point = object(value, `Continuation point ${index + 1} is invalid.`);
      const role = point.role;
      if (role !== "source" && role !== "continuation" && role !== "destination") throw new Error(`Continuation point ${index + 1} has an unsupported role.`);
      const endpoint = object(point.endpoint, `Continuation point ${index + 1} terminal is invalid.`);
      return {
        sheetId: textValue(point.sheetId, `continuation point ${index + 1} sheet id`, 96),
        gridReference: textValue(point.gridReference, `continuation point ${index + 1} grid reference`, 16),
        role: role as ProjectContinuationRole,
        endpoint: {
          componentId: textValue(endpoint.componentId, `continuation point ${index + 1} component id`, 96),
          terminalId: textValue(endpoint.terminalId, `continuation point ${index + 1} terminal id`, 96),
        },
      };
    }),
  };
}

function parseSheet(value: unknown, index: number): CircuitSheet {
  const sheet = object(value, `Sheet ${index + 1} is invalid.`);
  const kind = sheet.kind;
  if (kind !== "reference-dol" && kind !== "free-schematic") throw new Error(`Sheet ${index + 1} has an unsupported type.`);
  const document = parseDocument(sheet.document, index);
  const usesFixedDrawing = document.id === "reference-dol-motor-starter";
  // Older library loads used the Siemens document ID on an editable free sheet.
  const supportsReferenceSheet = usesFixedDrawing || document.id === "siemens-dol-motor-starter";
  if (kind === "reference-dol" ? !supportsReferenceSheet : usesFixedDrawing) throw new Error(`Sheet ${index + 1} type does not match its reference drawing model.`);
  if (kind === "reference-dol" && (document.graphics?.length ?? 0) > 0) throw new Error(`Sheet ${index + 1} user-drawn graphics are supported on free schematic sheets only.`);
  return { id: textValue(sheet.id, `sheet ${index + 1} id`, 96), name: textValue(sheet.name, `sheet ${index + 1} name`, 80), kind, document };
}

function parseDocument(value: unknown, sheetIndex: number): CircuitDocument {
  const document = object(value, `Sheet ${sheetIndex + 1} document is invalid.`);
  const componentsValue = array(document.components, `Sheet ${sheetIndex + 1} components are invalid.`);
  const wiresValue = array(document.wires, `Sheet ${sheetIndex + 1} wires are invalid.`);
  const annotationsValue = document.annotations === undefined ? [] : array(document.annotations, `Sheet ${sheetIndex + 1} annotations are invalid.`);
  const graphicsValue = document.graphics === undefined ? [] : array(document.graphics, `Sheet ${sheetIndex + 1} graphics are invalid.`);
  if (componentsValue.length > 2000 || wiresValue.length > 5000 || annotationsValue.length > 1000 || graphicsValue.length > 2000) throw new Error(`Sheet ${sheetIndex + 1} exceeds import limits.`);
  if (document.useDraftingLayerOrder !== undefined && typeof document.useDraftingLayerOrder !== "boolean") throw new Error("Invalid drafting layer order setting.");
  const drawingGrid = document.drawingGrid === undefined ? undefined : parseDrawingGrid(document.drawingGrid);
  const parsed: CircuitDocument = {
    id: textValue(document.id, `sheet ${sheetIndex + 1} document id`, 96),
    name: textValue(document.name, `sheet ${sheetIndex + 1} document name`, 80),
    description: textValue(document.description, `sheet ${sheetIndex + 1} document description`, 400),
    revision: integer(document.revision, `sheet ${sheetIndex + 1} document revision`),
    components: componentsValue.map((component, componentIndex) => parseComponent(component, sheetIndex, componentIndex)),
    wires: wiresValue.map((wire, wireIndex) => parseWire(wire, sheetIndex, wireIndex)),
    ...(document.annotations === undefined ? {} : { annotations: annotationsValue.map((annotation, annotationIndex) => parseAnnotation(annotation, sheetIndex, annotationIndex)) }),
    ...(document.graphics === undefined ? {} : { graphics: graphicsValue.map((graphic, graphicIndex) => parseGraphic(graphic, sheetIndex, graphicIndex, drawingGrid?.units === "mm")) }),
    ...(document.draftingLayers === undefined ? {} : { draftingLayers: parseDraftingLayers(document.draftingLayers) }),
    ...(typeof document.useDraftingLayerOrder === "boolean" && { useDraftingLayerOrder: document.useDraftingLayerOrder }),
    ...(document.guides === undefined ? {} : { guides: parseDrawingGuides(document.guides) }),
    ...(document.printLayout === undefined ? {} : { printLayout: parsePrintLayout(document.printLayout) }),
    ...(drawingGrid === undefined ? {} : { drawingGrid }),
  };
  const ids = new Set(parsed.draftingLayers?.map((layer) => layer.id));
  if ([...parsed.components, ...parsed.wires].some((entity) => entity.layerId !== undefined && !ids.has(entity.layerId))) {
    throw new Error(`Sheet ${sheetIndex + 1} contains a component or wire with an unknown drafting layer.`);
  }
  if (parsed.annotations && new Set(parsed.annotations.map((annotation) => annotation.id)).size !== parsed.annotations.length) throw new Error(`Sheet ${sheetIndex + 1} annotations must have unique ids.`);
  if (parsed.graphics && new Set(parsed.graphics.map((graphic) => graphic.id)).size !== parsed.graphics.length) throw new Error(`Sheet ${sheetIndex + 1} graphics must have unique ids.`);
  const issues = validateCircuit(parsed, catalogById).filter(({ severity }) => severity === "error");
  if (issues.length) throw new Error(`Sheet ${sheetIndex + 1} has invalid terminal topology: ${issues[0].message}`);
  return parsed;
}

function parseDrawingGrid(value: unknown): DrawingGrid {
  const raw = object(value, "Invalid drawing grid.");
  const grid = { displaySpacing: raw.displaySpacing, snapSpacing: raw.snapSpacing, snapEnabled: raw.snapEnabled, ...(raw.units === undefined ? {} : { units: raw.units }) } as DrawingGrid;
  if (!validDrawingGrid(grid)) throw new Error("Invalid drawing grid spacing, snap setting or unit.");
  return grid;
}

function parsePrintLayout(value: unknown): PrintLayout {
  const raw = object(value, "Invalid print layout.");
  const layout = {
    format: raw.format, orientation: raw.orientation, customWidthMm: raw.customWidthMm,
    customHeightMm: raw.customHeightMm, marginMm: raw.marginMm, unitsPerMm: raw.unitsPerMm,
    x: raw.x, y: raw.y, visible: raw.visible, title: raw.title,
  } as PrintLayout;
  if (!validPrintLayout(layout)) throw new Error("Invalid print layout dimensions, margin or scale.");
  return layout;
}

function parseDrawingGuides(value: unknown): DrawingGuide[] {
  const guides = array(value, "Drawing guides must be an array.");
  if (guides.length > MAX_DRAWING_GUIDES) throw new Error("Too many drawing guides.");
  const ids = new Set<string>();
  return guides.map(raw => {
    const guide = object(raw, "Invalid drawing guide.");
    const id = textValue(guide.id, "drawing guide id", 96);
    if (ids.has(id)) throw new Error("Drawing guide ids must be unique.");
    ids.add(id);
    if (guide.axis !== "x" && guide.axis !== "y") throw new Error("Invalid drawing guide axis.");
    if (typeof guide.hidden !== "boolean" || typeof guide.locked !== "boolean") throw new Error("Invalid drawing guide flags.");
    return { id, axis: guide.axis, coordinate: finiteNumber(guide.coordinate, "drawing guide coordinate"), hidden: guide.hidden, locked: guide.locked };
  });
}

function parseDraftingStyle(value: Record<string, unknown>, kind: string): DraftingStyle {
  const color = value.draftingColor === undefined ? undefined : textValue(value.draftingColor, `${kind} drafting color`, 7);
  if (color !== undefined && !/^#[0-9a-f]{6}$/i.test(color)) throw new Error(`${kind} drafting color must be a six-digit hex color.`);
  const lineWeight = value.lineWeight;
  if (lineWeight !== undefined && !validLineWeight(lineWeight)) throw new Error(`${kind} lineweight must be between 0.5 and 12 drawing units.`);
  const lineType = draftingLineTypes.find((type) => value.lineType === type);
  if (value.lineType !== undefined && !lineType) throw new Error(`${kind} line type is invalid.`);
  return {
    ...(color !== undefined && { draftingColor: color }),
    ...(lineWeight !== undefined && { lineWeight }),
    ...(lineType && { lineType }),
  };
}

function parseDraftingLayers(value: unknown): DraftingLayer[] {
  const layers = array(value, "Drafting layers must be an array.");
  if (layers.length > MAX_DRAFTING_LAYERS) throw new Error("A sheet cannot have more than 64 named drafting layers.");
  const parsed = layers.map((item) => {
    const layer = object(item, "Drafting layer is invalid.");
    if (layer.locked !== undefined && typeof layer.locked !== "boolean") throw new Error("Invalid drafting layer lock.");
    if (layer.hidden !== undefined && typeof layer.hidden !== "boolean") throw new Error("Invalid drafting layer visibility.");
    return {
      id: textValue(layer.id, "drafting layer id", 64),
      name: textValue(layer.name, "drafting layer name", 64),
      ...parseDraftingStyle(layer, "Layer"),
      ...(layer.hidden !== undefined && { hidden: layer.hidden }),
      ...(layer.locked !== undefined && { locked: layer.locked }),
    };
  });
  if (new Set(parsed.map((layer) => layer.id)).size !== parsed.length || new Set(parsed.map((layer) => layer.name.toLowerCase())).size !== parsed.length) {
    throw new Error("Drafting layers must have unique IDs and names.");
  }
  return parsed;
}

function parseGraphic(value: unknown, sheetIndex: number, graphicIndex: number, millimetres: boolean): SchematicGraphic {
  const graphic = object(value, `Sheet ${sheetIndex + 1} graphic ${graphicIndex + 1} is invalid.`);
  if (!["line", "rectangle", "ellipse", "polyline", "polygon"].includes(String(graphic.kind))) throw new Error("Graphic kind must be line, rectangle, ellipse, polyline or polygon.");
  const kind = graphic.kind as SchematicGraphic["kind"];
  let points: SchematicGraphicPoint[] | undefined;
  let x1: number; let y1: number; let x2: number; let y2: number;
  if (kind === "polyline" || kind === "polygon") {
    const pointsValue = array(graphic.points, "Graphic vertices are invalid.");
    if (pointsValue.length > 200) throw new Error("A graphic path may have at most 200 vertices.");
    points = pointsValue.map((item, index) => {
      const point = object(item, `Graphic vertex ${index + 1} is invalid.`);
      const x = finiteNumber(point.x, "graphic vertex x"); const y = finiteNumber(point.y, "graphic vertex y");
      return { x, y };
    });
    if (kind === "polygon" && points.length > 1 && points[0].x === points.at(-1)?.x && points[0].y === points.at(-1)?.y) points.pop();
    const minimum = kind === "polygon" ? 3 : 2;
    if (points.length < minimum || points.some((point, index) => index > 0 && point.x === points![index - 1].x && point.y === points![index - 1].y)) throw new Error(`${kind} needs at least ${minimum} distinct consecutive vertices.`);
    const xs = points.map((point) => point.x); const ys = points.map((point) => point.y);
    x1 = Math.min(...xs); y1 = Math.min(...ys); x2 = Math.max(...xs); y2 = Math.max(...ys);
    const repairablePanelOpening = millimetres && graphic.panelCutout === true && kind === "polygon" && !hasNoncollinearVertices(points);
    if (graphicPathLength(points) < 4 || (kind === "polygon" && !polygonHasArea(points) && !repairablePanelOpening)) throw new Error("Graphic path must span at least 4 units and polygons must enclose an area.");
  } else {
    x1 = finiteNumber(graphic.x1, "graphic x1"); y1 = finiteNumber(graphic.y1, "graphic y1");
    x2 = finiteNumber(graphic.x2, "graphic x2"); y2 = finiteNumber(graphic.y2, "graphic y2");
    const minimum = millimetres ? 0.1 : 4;
    const span = kind === "line" ? Math.hypot(x2 - x1, y2 - y1) : Math.min(Math.abs(x2 - x1), Math.abs(y2 - y1));
    const repairablePanelOpening = millimetres && graphic.panelCutout === true && (kind === "rectangle" || kind === "ellipse") && span === 0;
    if (span < minimum - 1e-8 && !repairablePanelOpening) throw new Error("Graphic must span at least " + minimum + " units.");
  }
  const color = textValue(graphic.color, "graphic color", 7);
  if (!/^#[0-9a-f]{6}$/i.test(color)) throw new Error("Graphic color must be a six-digit hex color.");
  if ((kind === "line" || kind === "polyline") && graphic.fillColor != null) throw new Error("Only rectangles, ellipses and polygons support a fill color.");
  const fillColor = graphic.fillColor === undefined ? undefined : graphic.fillColor === null ? null : textValue(graphic.fillColor, "graphic fill color", 7);
  if (typeof fillColor === "string" && !/^#[0-9a-f]{6}$/i.test(fillColor)) throw new Error("Graphic fill color must be a six-digit hex color.");
  const strokeWidth = finiteNumber(graphic.strokeWidth, "graphic stroke width");
  if (strokeWidth < 1 || strokeWidth > 12) throw new Error("Graphic stroke width must be between 1 and 12.");
  const deviceLink = graphic.deviceLink === undefined ? undefined : object(graphic.deviceLink, "Graphic device link is invalid.");
  const labelHidden = graphic.labelHidden;
  if (labelHidden !== undefined && typeof labelHidden !== "boolean") throw new Error("Graphic label visibility must be a boolean.");
  const footprintReviewRequired = graphic.footprintReviewRequired;
  if (footprintReviewRequired !== undefined && typeof footprintReviewRequired !== "boolean") throw new Error("Graphic footprint review status must be a boolean.");
  const panelCutout = graphic.panelCutout;
  if (panelCutout !== undefined && typeof panelCutout !== "boolean") throw new Error("Panel cutout must be a boolean.");
  if (panelCutout && kind !== "rectangle" && kind !== "ellipse" && kind !== "polygon") throw new Error("Panel cutout requires a closed shape.");
  const panelBoundary = graphic.panelBoundary;
  if (panelBoundary !== undefined && typeof panelBoundary !== "boolean") throw new Error("Panel boundary must be a boolean.");
  if (panelBoundary && (kind !== "rectangle" || panelCutout)) throw new Error("Panel boundary requires a rectangle separate from its cutouts.");
  return { ...(panelBoundary && { panelBoundary }), ...(panelCutout && { panelCutout }), ...(footprintReviewRequired && deviceLink && { footprintReviewRequired }), ...(labelHidden !== undefined && { labelHidden }), ...(deviceLink && { deviceLink: {
    sheetId: textValue(deviceLink.sheetId, "linked device sheet id", 96),
    componentId: textValue(deviceLink.componentId, "linked device component id", 96),
  } }), id: textValue(graphic.id, "graphic id", 120), name: textValue(graphic.name, "graphic name", 80), kind, x1, y1, x2, y2, ...(points ? { points } : {}), color, ...(graphic.fillColor === undefined ? {} : { fillColor }), strokeWidth };
}

function parseAnnotation(value: unknown, sheetIndex: number, annotationIndex: number): SchematicAnnotation {
  const annotation = object(value, `Sheet ${sheetIndex + 1} annotation ${annotationIndex + 1} is invalid.`);
  const x = finiteNumber(annotation.x, "annotation x");
  const y = finiteNumber(annotation.y, "annotation y");
  const color = textValue(annotation.color, "annotation color", 7);
  if (!/^#[0-9a-f]{6}$/i.test(color)) throw new Error("Annotation color must be a six-digit hex color.");
  const fontSize = annotation.fontSize === undefined ? undefined : finiteNumber(annotation.fontSize, "annotation text size");
  if (fontSize !== undefined && (fontSize < 8 || fontSize > 48)) throw new Error("Annotation text size must be between 8 and 48.");
  const rotation = annotation.rotation === undefined ? undefined : finiteNumber(annotation.rotation, "annotation rotation");
  if (rotation !== undefined && (rotation < 0 || rotation >= 360)) throw new Error("Annotation rotation must be between 0 and 359 degrees.");
  const textAnchor = annotation.textAnchor === undefined ? undefined : textValue(annotation.textAnchor, "annotation text alignment", 6);
  if (textAnchor !== undefined && !["start", "middle", "end"].includes(textAnchor)) throw new Error("Annotation text alignment must be left, center, or right.");
  const fontWeight = annotation.fontWeight === undefined ? undefined : finiteNumber(annotation.fontWeight, "annotation text weight");
  if (fontWeight !== undefined && ![400, 600, 700].includes(fontWeight)) throw new Error("Annotation text weight must be 400, 600, or 700.");
  const lineSpacing = annotation.lineSpacing === undefined ? undefined : finiteNumber(annotation.lineSpacing, "annotation line spacing");
  if (lineSpacing !== undefined && (lineSpacing < 1 || lineSpacing > 3)) throw new Error("Annotation line spacing must be between 1 and 3.");
  const fontStyle = annotation.fontStyle === undefined ? undefined : textValue(annotation.fontStyle, "annotation font style", 6);
  if (fontStyle !== undefined && fontStyle !== "normal" && fontStyle !== "italic") throw new Error("Annotation font style must be normal or italic.");
  const backgroundColor = annotation.backgroundColor === undefined ? undefined : textValue(annotation.backgroundColor, "annotation background color", 7);
  if (backgroundColor !== undefined && !/^#[0-9a-f]{6}$/i.test(backgroundColor)) throw new Error("Annotation background color must be a six-digit hex color.");
  const text = textValue(annotation.text, "annotation text", 500);
  const lines = text.split(/\r?\n/);
  if (lines.length > 8 || lines.some((line) => line.length > 160)) throw new Error("Annotation text must have at most 8 lines, with no line longer than 160 characters.");
  return { id: textValue(annotation.id, "annotation id", 120), text, x, y, color, ...(fontSize === undefined ? {} : { fontSize }), ...(rotation === undefined ? {} : { rotation }), ...(textAnchor === undefined ? {} : { textAnchor: textAnchor as SchematicAnnotation["textAnchor"] }), ...(fontWeight === undefined ? {} : { fontWeight: fontWeight as SchematicAnnotation["fontWeight"] }), ...(lineSpacing === undefined ? {} : { lineSpacing }), ...(fontStyle === undefined ? {} : { fontStyle: fontStyle as SchematicAnnotation["fontStyle"] }), ...(backgroundColor === undefined ? {} : { backgroundColor }) };
}

export function encodeCustomComponent(instance: ComponentInstance) {
  const { id, reference, x, y, layerId, zIndex, ...component } = instance;
  return { format: "adigun-electrocad-component", schemaVersion: 1, component };
}

export function parseCustomComponentJson(text: string): ComponentInstance {
  const root = object(JSON.parse(text), "The file must contain a custom component.");
  if (root.format !== "adigun-electrocad-component" || root.schemaVersion !== 1) {
    throw new Error("Unsupported custom component file format or version.");
  }
  const component = object(root.component, "The custom component data is missing.");
  if (component.definitionId !== "user.drawn-symbol" && component.definitionId !== "user.indicator-lamp") {
    throw new Error("Only user-drawn symbols and custom indicators can be imported.");
  }
  if (component.definitionId === "user.drawn-symbol" && component.customSymbolGraphics === undefined) {
    throw new Error("The user-drawn symbol has no drawing geometry.");
  }
  return parseComponent({ ...component, id: "imported-symbol", reference: "U1", x: 0, y: 0, layerId: undefined, zIndex: undefined }, 0, 0);
}

function parseComponent(value: unknown, sheetIndex: number, componentIndex: number): ComponentInstance {
  const component = object(value, `Sheet ${sheetIndex + 1} component ${componentIndex + 1} is invalid.`);
  const definitionId = textValue(component.definitionId, "component definition", 120);
  if (!catalogById.has(definitionId)) throw new Error(`Component definition ${definitionId} is not in the installed catalog.`);
  if (component.mirrored !== undefined && typeof component.mirrored !== "boolean") throw new Error("Component mirror setting is invalid.");
  const rotation = component.rotation;
  if (rotation !== 0 && rotation !== 90 && rotation !== 180 && rotation !== 270) throw new Error("Component rotation is invalid.");
  const size = component.size === undefined ? undefined : finiteNumber(component.size, "component size");
  if (size !== undefined && (size < .5 || size > maxSchematicSymbolSize(definitionId))) throw new Error(`Component size must be between 0.5 and ${maxSchematicSymbolSize(definitionId)}.`);
  const componentProperties = properties(component.properties);
  const schematicLayout = component.schematicLayout;
  if (schematicLayout !== undefined && (schematicLayout !== "grid-breaker" || !supportsGridBreakerLayout(catalogById.get(definitionId)!.symbolId))) {
    throw new Error("Schematic layout is invalid for this component.");
  }
  const customTerminals = component.customTerminals === undefined ? undefined :
    customTerminalDefinitions(component.customTerminals, definitionId, componentProperties);
  const customTerminalOffsets = component.customTerminalOffsets === undefined ? undefined : customTerminalOffsetsValue(component.customTerminalOffsets, definitionId, customTerminals);
  const customSymbolGraphics = component.customSymbolGraphics === undefined ? undefined : userSymbolGraphics(component.customSymbolGraphics, definitionId);
  return {
    id: textValue(component.id, "component id", 120), definitionId, reference: textValue(component.reference, "component reference", 12),
    ...(component.displayName === undefined ? {} : { displayName: optionalText(component.displayName, "component display name", 80) }),
    x: finiteNumber(component.x, "component x"), y: finiteNumber(component.y, "component y"), rotation: rotation as 0 | 90 | 180 | 270, size,
    ...(component.mirrored === undefined ? {} : { mirrored: component.mirrored }),
    ...(schematicLayout === undefined ? {} : { schematicLayout }),
    ...parseDraftingStyle(component, "Component"),
    ...(component.layerId !== undefined && { layerId: textValue(component.layerId, "component drafting layer id", 64) }),
    ...(component.zIndex === undefined ? {} : { zIndex: integer(component.zIndex, "component stacking index") }),
    ...(customTerminals === undefined ? {} : { customTerminals }),
    ...(customTerminalOffsets === undefined ? {} : { customTerminalOffsets }),
    ...(customSymbolGraphics === undefined ? {} : { customSymbolGraphics }),
    ...(component.terminalLabels === undefined ? {} : { terminalLabels: terminalLabelOverrides(component.terminalLabels, definitionId, componentProperties, customTerminals) }),
    properties: componentProperties,
      ...(component.customProperties === undefined ? {} : { customProperties: customProperties(component.customProperties) }),
  };
}

function parseWire(value: unknown, sheetIndex: number, wireIndex: number): Wire {
  const wire = object(value, `Sheet ${sheetIndex + 1} wire ${wireIndex + 1} is invalid.`);
  const points = array(wire.points, "Wire routing points are invalid.").map((point) => {
    const value = object(point, "Wire routing point is invalid.");
    return { x: finiteNumber(value.x, "wire point x"), y: finiteNumber(value.y, "wire point y") };
  });
  const branchOfWireId = wire.branchOfWireId === undefined ? undefined : textValue(wire.branchOfWireId, "branch parent wire id", 120);
  const branchSource = wire.branchSource === undefined ? undefined : wire.branchSource;
  const branchPosition = wire.branchPosition === undefined ? undefined : finiteNumber(wire.branchPosition, "branch position");
  const autoRouteGrid = wire.autoRouteGrid === undefined ? undefined : finiteNumber(wire.autoRouteGrid, "automatic route grid");
  if (autoRouteGrid !== undefined && (autoRouteGrid < .1 || autoRouteGrid > 10000)) throw new Error("Automatic route grid must be between 0.1 and 10000.");
  const branchFields = [branchOfWireId, branchSource, branchPosition].filter((field) => field !== undefined).length;
  if (branchFields !== 0 && branchFields !== 3) throw new Error("Wire branch reference is incomplete.");
  if (branchSource !== undefined && branchSource !== "from" && branchSource !== "to") throw new Error("Wire branch source must be from or to.");
  if (branchPosition !== undefined && (branchPosition <= 0 || branchPosition >= 1)) throw new Error("Wire branch position must be between 0 and 1.");
  return { id: textValue(wire.id, "wire id", 120), from: endpoint(wire.from, "wire source"), to: endpoint(wire.to, "wire target"), points, ...(autoRouteGrid !== undefined && { autoRouteGrid }), netName: optionalText(wire.netName, "wire net name", 80), ...parseDraftingStyle(wire, "Wire"), ...(wire.layerId !== undefined && { layerId: textValue(wire.layerId, "wire drafting layer id", 64) }), ...(branchOfWireId ? { branchOfWireId, branchSource: branchSource as "from" | "to", branchPosition } : {}) };
}

function endpoint(value: unknown, label: string): TerminalEndpoint {
  const endpoint = object(value, `${label} is invalid.`);
  return { componentId: textValue(endpoint.componentId, `${label} component`, 120), terminalId: textValue(endpoint.terminalId, `${label} terminal`, 80) };
}

function properties(value: unknown): Record<string, string | number | boolean> {
  const input = object(value, "Component properties are invalid.");
  const entries = Object.entries(input);
  if (entries.length > 40) throw new Error("A component has too many properties.");
  const result: Record<string, string | number | boolean> = {};
  for (const [key, item] of entries) {
    if (key.length > 64 || !["string", "number", "boolean"].includes(typeof item) || (typeof item === "number" && !Number.isFinite(item))) throw new Error("A component property is invalid.");
    result[key] = item as string | number | boolean;
  }
  return result;
}

function customProperties(value: unknown): Record<string, string> {
  const input = object(value, "Custom component data is invalid.");
  const entries = Object.entries(input);
  if (entries.length > 20) throw new Error("A component may have at most 20 custom fields.");
  const result: Record<string, string> = {};
  for (const [rawKey, item] of entries) {
    const key = rawKey.trim();
    if (!key || key.length > 40 || ["__proto__", "constructor", "prototype"].includes(key.toLowerCase()) || typeof item !== "string" || item.length > 240) throw new Error("A custom component field is invalid.");
    if (Object.keys(result).some((existing) => existing.toLowerCase() === key.toLowerCase())) throw new Error("Custom component field names must be unique.");
    result[key] = item;
  }
  return result;
}

function customTerminalDefinitions(value: unknown, definitionId: string, componentProperties: ReturnType<typeof properties>): TerminalDefinition[] {
  const values = array(value, "Custom component terminals are invalid.");
  if (!isUserSymbolDefinition(definitionId)) {
    const expected = Object.entries(componentProperties)
      .map(([key, setting]) => genericTopologyTerminalsForChange(definitionId, key, setting))
      .find(terminals => terminals !== undefined);
    if (!expected || values.length !== expected.length || !expected.every((pin, index) => {
      const item = object(values[index], "Generic profile terminal is invalid.");
      return item.id === pin.id && item.label === pin.label && item.kind === pin.kind && item.direction === pin.direction;
    })) throw new Error("Saved terminals must match the selected generic topology or belong to a user-defined symbol.");
    return expected;
  }
  if (values.length < 2 || values.length > 8) throw new Error("A user-defined symbol must have between 2 and 8 terminals.");
  const terminals = values.map((item) => {
    const terminal = object(item, "Custom component terminal is invalid.");
    const id = textValue(terminal.id, "custom terminal id", 8);
    const label = textValue(terminal.label, "custom terminal label", 8);
    const kind = terminal.kind;
    const direction = terminal.direction;
    if (!/^t[1-8]$/.test(id) || !["control", "power", "protective-earth"].includes(String(kind))) throw new Error("Custom terminal id or kind is invalid.");
    if (!["input", "output", "bidirectional"].includes(String(direction))) throw new Error("Custom terminal direction is invalid.");
    return { id, label, kind: kind as TerminalDefinition["kind"], direction: direction as TerminalDefinition["direction"] };
  });
  if (new Set(terminals.map((terminal) => terminal.id)).size !== terminals.length || !["t1", "t2"].every((id) => terminals.some((terminal) => terminal.id === id))) throw new Error("Custom terminals must keep unique t1 and t2 identities.");
  return terminals;
}

function customTerminalOffsetsValue(value: unknown, definitionId: string, customTerminals?: TerminalDefinition[]): Record<string, { x: number; y: number }> {
  if (!isUserSymbolDefinition(definitionId) || !customTerminals) throw new Error("Custom terminal positions require configured user-symbol terminals.");
  const source = object(value, "Custom terminal positions are invalid.");
  const entries = Object.entries(source);
  if (entries.length > 6) throw new Error("A user symbol may position at most 6 added terminals.");
  const terminalIds = new Set(customTerminals.map((terminal) => terminal.id));
  const result: Record<string, { x: number; y: number }> = {};
  for (const [terminalId, rawPoint] of entries) {
    if (!/^t[3-8]$/.test(terminalId) || !terminalIds.has(terminalId)) throw new Error(`Custom terminal position ${terminalId} is not an added terminal.`);
    const point = object(rawPoint, "Custom terminal position is invalid.");
    const x = finiteNumber(point.x, "custom terminal x offset");
    const y = finiteNumber(point.y, "custom terminal y offset");
    if (x < -60 || x > 60 || y < -60 || y > 60) throw new Error("Custom terminal offsets must be between -60 and 60 units.");
    result[terminalId] = { x, y };
  }
  return result;
}

function userSymbolGraphics(value: unknown, definitionId: string): UserSymbolGraphic[] {
  if (definitionId !== "user.drawn-symbol") throw new Error("Custom drawing geometry is only supported on user-drawn symbols.");
  const values = array(value, "User symbol graphics are invalid.");
  if (!values.length || values.length > 40) throw new Error("A user-drawn symbol must contain between 1 and 40 drawing primitives.");
  return values.map((item) => {
    const graphic = object(item, "User symbol graphic is invalid.");
    if (!["line", "rectangle", "ellipse", "polyline", "polygon"].includes(String(graphic.kind))) throw new Error("User symbol graphic kind is invalid.");
    const kind = graphic.kind as UserSymbolGraphic["kind"];
    let points: SchematicGraphicPoint[] | undefined;
    let x1: number; let y1: number; let x2: number; let y2: number;
    if (kind === "polyline" || kind === "polygon") {
      const values = array(graphic.points, "User symbol graphic vertices are invalid.");
      if (values.length > 200) throw new Error("A user symbol path may have at most 200 vertices.");
      points = values.map((value) => {
        const point = object(value, "User symbol graphic vertex is invalid.");
        const x = finiteNumber(point.x, "user symbol vertex x"); const y = finiteNumber(point.y, "user symbol vertex y");
        if (x < -55 || x > 55 || y < -35 || y > 35) throw new Error("User symbol geometry must stay within the symbol drawing bounds.");
        return { x, y };
      });
      const minimum = kind === "polygon" ? 3 : 2;
      if (points.length < minimum || points.some((point, index) => index > 0 && point.x === points![index - 1].x && point.y === points![index - 1].y)) throw new Error(`User symbol ${kind} needs at least ${minimum} distinct consecutive vertices.`);
      const xs = points.map((point) => point.x); const ys = points.map((point) => point.y);
      x1 = Math.min(...xs); y1 = Math.min(...ys); x2 = Math.max(...xs); y2 = Math.max(...ys);
      const length = points.slice(1).reduce((sum, point, index) => sum + Math.hypot(point.x - points![index].x, point.y - points![index].y), 0);
      const area = kind === "polygon" ? Math.abs(points.reduce((sum, point, index) => { const next = points![(index + 1) % points!.length]; return sum + point.x * next.y - next.x * point.y; }, 0)) / 2 : 0;
      if (length < 4 || (kind === "polygon" && area < 4)) throw new Error("User symbol path must span at least 4 units and polygons must enclose an area.");
    } else {
      x1 = finiteNumber(graphic.x1, "user symbol x1"); y1 = finiteNumber(graphic.y1, "user symbol y1");
      x2 = finiteNumber(graphic.x2, "user symbol x2"); y2 = finiteNumber(graphic.y2, "user symbol y2");
      if ([x1, x2].some((x) => x < -55 || x > 55) || [y1, y2].some((y) => y < -35 || y > 35)) throw new Error("User symbol geometry must stay within the symbol drawing bounds.");
      if (kind === "line" ? Math.hypot(x2 - x1, y2 - y1) < 4 : Math.abs(x2 - x1) < 4 || Math.abs(y2 - y1) < 4) throw new Error("User symbol graphic must span at least 4 units.");
    }
    const color = textValue(graphic.color, "user symbol stroke color", 7);
    if (!/^#[0-9a-f]{6}$/i.test(color)) throw new Error("User symbol stroke color must be a six-digit hex color.");
    if ((kind === "line" || kind === "polyline") && graphic.fillColor != null) throw new Error("Only closed user symbol shapes support a fill color.");
    const fillColor = graphic.fillColor === undefined ? undefined : graphic.fillColor === null ? null : textValue(graphic.fillColor, "user symbol fill color", 7);
    if (typeof fillColor === "string" && !/^#[0-9a-f]{6}$/i.test(fillColor)) throw new Error("User symbol fill color must be a six-digit hex color.");
    const strokeWidth = finiteNumber(graphic.strokeWidth, "user symbol stroke width");
    if (strokeWidth < 1 || strokeWidth > 12) throw new Error("User symbol stroke width must be between 1 and 12.");
    return { kind, x1, y1, x2, y2, ...(points ? { points } : {}), color, ...(graphic.fillColor === undefined ? {} : { fillColor }), strokeWidth };
  });
}

function isUserSymbolDefinition(definitionId: string) {
  return definitionId === "user.indicator-lamp" || definitionId === "user.drawn-symbol";
}

function terminalLabelOverrides(value: unknown, definitionId: string, componentProperties: ReturnType<typeof properties>, customTerminals?: TerminalDefinition[]): Record<string, string> {
  const source = object(value, "Component terminal labels are invalid.");
  const terminals = new Set((customTerminals ?? catalogById.get(definitionId)?.terminals ?? []).map((terminal) => terminal.id));
  const entries = Object.entries(source);
  const result: Record<string, string> = {};
  for (const [terminalId, label] of entries) {
    if (typeof label !== "string" || !label.trim() || label.length > 8) throw new Error("Component terminal labels must be non-empty and at most 8 characters.");
    if (!terminals.has(terminalId)) {
      // Older editors retained labels after a generic profile removed their pins.
      const formerPin = Object.entries(componentProperties).some(([property, setting]) =>
        genericTopologyTerminalsForChange(definitionId, property, setting) &&
        genericTopologyChoices(definitionId, property)?.some(choice =>
          genericTopologyTerminalsForChange(definitionId, property, choice)?.some(pin => pin.id === terminalId)));
      if (formerPin) continue;
      throw new Error(`Component terminal label ${terminalId} is not a catalog terminal.`);
    }
    result[terminalId] = label.trim();
  }
  return result;
}

function object(value: unknown, message: string): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(message);
  return value as Record<string, unknown>;
}

function array(value: unknown, message: string): unknown[] {
  if (!Array.isArray(value)) throw new Error(message);
  return value;
}

function textValue(value: unknown, label: string, maxLength: number): string {
  if (typeof value !== "string" || !value.trim() || value.length > maxLength) throw new Error(`The ${label} must be a non-empty string of at most ${maxLength} characters.`);
  return value.trim();
}

function optionalText(value: unknown, label: string, maxLength: number): string | undefined {
  if (value === undefined) return undefined;
  return textValue(value, label, maxLength);
}

function finiteNumber(value: unknown, label: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) throw new Error(`The ${label} must be a finite number.`);
  return value;
}

function integer(value: unknown, label: string): number {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0) throw new Error(`The ${label} must be a non-negative integer.`);
  return value;
}


