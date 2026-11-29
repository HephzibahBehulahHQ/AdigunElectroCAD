import type { CircuitDocument, SchematicGraphic, SchematicGraphicPoint } from "../types/electrical";
import { panelHardwareBounds, panelMountingPattern, rotateOffset } from "../cad/componentGeometry";

type MetricProfile = SchematicGraphic & { mountingCentre?: true };

export function metricSheetProfiles(document: CircuitDocument): MetricProfile[] {
  const graphics: MetricProfile[] = [...(document.graphics ?? [])];
  const hiddenLayers = new Set(document.draftingLayers?.filter(layer => layer.hidden).map(layer => layer.id));
  for (const component of document.components) {
    if (component.layerId && hiddenLayers.has(component.layerId)) continue;
    const bounds = panelHardwareBounds(component);
    if (!bounds) continue;
    const profile = { id: component.id, name: component.reference, color: "#2272ad", fillColor: null, strokeWidth: 1 };
    graphics.push({ ...profile, kind: "rectangle", x1: bounds.left, y1: bounds.top, x2: bounds.right, y2: bounds.bottom });
    const mounting = panelMountingPattern(component);
    if (!mounting) continue;
    for (const [index, centre] of mounting.centres.entries()) {
      const offset = rotateOffset(centre.x, centre.y, component.rotation);
      const x = component.x + offset.x;
      const y = component.y + offset.y;
      if (mounting.bore > 0) {
        const radius = mounting.bore / 2;
        graphics.push({ ...profile, id: `${component.id}-bore-${index}`, kind: "ellipse", panelCutout: true,
          x1: x - radius, y1: y - radius, x2: x + radius, y2: y + radius });
      }
      graphics.push(
        { ...profile, id: `${component.id}-centre-x-${index}`, kind: "line", mountingCentre: true, x1: x - 5, y1: y, x2: x + 5, y2: y },
        { ...profile, id: `${component.id}-centre-y-${index}`, kind: "line", mountingCentre: true, x1: x, y1: y - 5, x2: x, y2: y + 5 },
      );
    }
  }
  return graphics;
}

export function exportMetricProfileDxf(graphics: readonly MetricProfile[]): string {
  const records: (string | number)[] = [];
  const write = (...values: (string | number)[]) => records.push(...values);
  const vertex = (point: SchematicGraphicPoint, code = 10) => write(code, point.x, code + 10, -point.y);

  write(0, "SECTION", 2, "HEADER", 9, "$ACADVER", 1, "AC1015", 9, "$INSUNITS", 70, 4, 0, "ENDSEC");
  const layers = ["0", "PROFILES", "CUTOUTS", "PANEL_BOUNDARY", "MOUNTING_CENTRES"];
  write(0, "SECTION", 2, "TABLES", 0, "TABLE", 2, "LAYER", 100, "AcDbSymbolTable", 70, layers.length);
  for (const layer of layers) {
    write(0, "LAYER", 100, "AcDbSymbolTableRecord", 100, "AcDbLayerTableRecord", 2, layer, 70, 0, 62, 7, 6, "CONTINUOUS");
  }
  write(0, "ENDTAB", 0, "ENDSEC", 0, "SECTION", 2, "ENTITIES");

  for (const graphic of graphics) {
    const { x1, x2, y1, y2 } = graphic;
    const layer = graphic.mountingCentre ? "MOUNTING_CENTRES" :
      graphic.panelCutout ? "CUTOUTS" : graphic.panelBoundary ? "PANEL_BOUNDARY" : "PROFILES";
    const entity = (name: string, subclass: string) => write(0, name, 100, "AcDbEntity", 8, layer, 100, subclass);
    if (graphic.kind === "line") {
      entity("LINE", "AcDbLine");
      vertex({ x: x1, y: y1 });
      vertex({ x: x2, y: y2 }, 11);
    } else if (graphic.kind === "ellipse") {
      const rx = Math.abs(x2 - x1) / 2;
      const ry = Math.abs(y2 - y1) / 2;
      const centre = { x: (x1 + x2) / 2, y: (y1 + y2) / 2 };
      if (rx === ry) {
        entity("CIRCLE", "AcDbCircle");
        vertex(centre);
        write(40, rx);
      } else {
        entity("ELLIPSE", "AcDbEllipse");
        vertex(centre);
        vertex(rx >= ry ? { x: rx, y: 0 } : { x: 0, y: -ry }, 11);
        write(40, Math.min(rx, ry) / Math.max(rx, ry), 41, 0, 42, 2 * Math.PI);
      }
    } else {
      const points = graphic.kind === "rectangle" ?
        [{ x: x1, y: y1 }, { x: x2, y: y1 }, { x: x2, y: y2 }, { x: x1, y: y2 }] : graphic.points;
      if (!points?.length) continue;
      entity("LWPOLYLINE", "AcDbPolyline");
      write(90, points.length, 70, graphic.kind === "polyline" ? 0 : 1);
      for (const point of points) vertex(point);
    }
  }
  write(0, "ENDSEC", 0, "EOF");
  return records.join("\r\n") + "\r\n";
}
