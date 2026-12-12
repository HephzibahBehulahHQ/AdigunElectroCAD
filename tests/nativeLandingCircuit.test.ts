import { describe, expect, it } from "vitest";
import { createNativeLandingRuntime, nativeLandingParameter, nativeLandingProject, nativeLandingPulse, nativeLandingRuns } from "../src/app/nativeLandingCircuit";
import {advanceCircuitClock} from "../src/simulation/circuitClock";
import {catalogById} from "../src/catalog/dolCatalog";
import { SOURCE_BACKED_DOL_TEMPLATE_ID } from "../src/projects/sourcedDolTemplate";
const motor = (runtime: ReturnType<typeof createNativeLandingRuntime>) => nativeLandingRuns(runtime).find(({reference})=>reference==="M1")!;

describe("Landing uses the native source-backed Studio project",()=>{
  it("loads the real wired project and retains native motor outputs through a start/stop sequence",()=>{
    const projectBefore=JSON.stringify(nativeLandingProject);
    expect(nativeLandingProject.sheets[0].document.id).toBe(SOURCE_BACKED_DOL_TEMPLATE_ID);
    expect(nativeLandingProject.sheets[0].document.wires.length).toBeGreaterThan(15);
    let runtime=createNativeLandingRuntime();
    const initial=JSON.stringify(runtime);
    expect(motor(runtime).output.value).toBe("STANDBY");
    runtime=nativeLandingPulse(runtime,"start");
    expect(motor(runtime).evaluatedProperties.energized).toBe(true);
    expect(motor(runtime).output.value).toBe("1470 rpm / 7.5 kW");
    for(let i=0;i<10;i++)runtime=advanceCircuitClock(runtime,catalogById,0.1);
    expect(motor(runtime).evaluatedProperties.energized).toBe(true);
    runtime=nativeLandingPulse(runtime,"stop");
    expect(motor(runtime).evaluatedProperties.energized).toBe(false);
    expect(motor(runtime).output.value).toBe("STANDBY");
    expect(JSON.stringify(nativeLandingProject)).toBe(projectBefore);
    expect(JSON.stringify(createNativeLandingRuntime())).toBe(initial);
  });
  it("preserves the native separate-supply topology and overload reset behaviour",()=>{
    let runtime=nativeLandingPulse(createNativeLandingRuntime(),"start");
    runtime=nativeLandingParameter(runtime,"breaker","closed",false);
    expect(motor(runtime).evaluatedProperties.energized).toBe(false);
    expect(nativeLandingRuns(runtime).find(({reference})=>reference==="KM1")!.evaluatedProperties.energized).toBe(true);
    runtime=nativeLandingParameter(runtime,"breaker","closed",true);
    expect(motor(runtime).evaluatedProperties.energized).toBe(true);
    runtime=nativeLandingPulse(runtime,"start");
    runtime=nativeLandingParameter(runtime,"overload","tripped",true);
    expect(motor(runtime).evaluatedProperties.energized).toBe(false);
    runtime=nativeLandingParameter(runtime,"overload","tripped",false);
    expect(motor(runtime).evaluatedProperties.energized).toBe(false);
    runtime=nativeLandingPulse(runtime,"start");
    expect(motor(runtime).evaluatedProperties.energized).toBe(true);
  });
  it("does not mutate the supplied runtime or permit editing protected runtime parameters",()=>{
    const runtime=createNativeLandingRuntime();const before=JSON.stringify(runtime);
    nativeLandingPulse(runtime,"start");expect(JSON.stringify(runtime)).toBe(before);
    expect(()=>nativeLandingParameter(runtime,"start","runtimeCoilEnergized",true)).toThrow();
  });
});
