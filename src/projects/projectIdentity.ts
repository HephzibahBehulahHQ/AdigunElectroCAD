import type {ElectricalProject} from '../types/electrical';
// Only genuinely new workspace instances get an ID; imports/reopening keep their native ID.
export function newProjectInstance(source:ElectricalProject,newId:()=>string=()=>crypto.randomUUID()):ElectricalProject{
  return{...structuredClone(source),id:newId()};
}
