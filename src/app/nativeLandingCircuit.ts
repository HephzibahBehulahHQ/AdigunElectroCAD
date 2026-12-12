import { createBlankProject, loadTemplateIntoSheet } from "../projects/starterProject";
import { templateLibrary } from "../projects/templateLibrary";
import { SOURCE_BACKED_DOL_TEMPLATE_ID } from "../projects/sourcedDolTemplate";
import { catalogById } from "../catalog/dolCatalog";
import { createProjectRuntimeDocument, executeProjectCircuitModels } from "../simulation/projectCircuitModels";
import { resetCircuitClock, setCircuitBooleanInput } from "../simulation/circuitClock";
import type { CircuitDocument } from "../types/electrical";

// The same library entry and load operation used by native Projects > Load into Free Sheet.
const blank = createBlankProject();
const template = templateLibrary.find(({id}) => id === SOURCE_BACKED_DOL_TEMPLATE_ID);
if (!template) throw new Error("Native motor-starter project is unavailable.");
export const nativeLandingProject = loadTemplateIntoSheet(blank, blank.sheets[0].id, template);
export const nativeLandingSheet = nativeLandingProject.sheets[0];
export const nativeLandingRuntimeId = (id: string) => `${nativeLandingSheet.id}::${id}`;
export const createNativeLandingRuntime = () => resetCircuitClock(createProjectRuntimeDocument(nativeLandingProject), catalogById);
export const nativeLandingRuns = (runtime: CircuitDocument) => executeProjectCircuitModels(nativeLandingProject, catalogById, undefined, runtime);
export function nativeLandingParameter(runtime: CircuitDocument, id: string, property: string, value: boolean): CircuitDocument {
  return setCircuitBooleanInput(runtime, catalogById, nativeLandingRuntimeId(id), property, value);
}
export function nativeLandingPulse(runtime: CircuitDocument, id: "start" | "stop"): CircuitDocument {
  return nativeLandingParameter(nativeLandingParameter(runtime, id, "pressed", true), id, "pressed", false);
}
