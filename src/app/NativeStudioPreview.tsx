import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Schematic } from "../components/Schematic";
import { catalogById } from "../catalog/dolCatalog";
import { advanceCircuitClock } from "../simulation/circuitClock";
import { initialDolState } from "../simulation/dolSimulator";
import { cameraBounds, zoomDrawingAt, type DrawingCamera } from "../cad/drawingCamera";
import { svgDrawingBounds } from "../cad/svgDrawingBounds";
import { createNativeLandingRuntime, nativeLandingParameter, nativeLandingPulse, nativeLandingRuns, nativeLandingRuntimeId, nativeLandingSheet } from "./nativeLandingCircuit";
import type { Locale } from "./localization";

const labels = {
  en: { title:"Native Studio circuit", close:"Close Q1", open:"Open Q1", start:"Start S1", stop:"Stop S0", trip:"Trip F1", resetTrip:"Reset F1", reset:"Reset", fit:"Fit drawing", zoomIn:"Zoom in", zoomOut:"Zoom out", diagram:"Native circuit preview. Drag to pan; use arrow keys to pan and + or − to zoom.", note:"Q1: motor power · X2: separate control supply · Nominal model" },
  de: { title:"Originale Studio-Schaltung", close:"Q1 schließen", open:"Q1 öffnen", start:"S1 starten", stop:"S0 stoppen", trip:"F1 auslösen", resetTrip:"F1 zurücksetzen", reset:"Zurücksetzen", fit:"Zeichnung einpassen", zoomIn:"Vergrößern", zoomOut:"Verkleinern", diagram:"Studio-Schaltung. Zum Verschieben ziehen oder Pfeiltasten verwenden; + und − zum Zoomen.", note:"Q1: Motorleistung · X2: separate Steuerspannung · Nennwertmodell" },
  yo: { title:"Àyíká iná Studio", close:"Pa Q1 dé", open:"Ṣí Q1", start:"Bẹ̀rẹ̀ S1", stop:"Dá S0 dúró", trip:"Mú F1 ṣiṣẹ́", resetTrip:"Tún F1 ṣe", reset:"Tún bẹ̀rẹ̀", fit:"Fi àwòrán wọ inú ààyè", zoomIn:"Sún mọ́", zoomOut:"Sún jìnnà", diagram:"Àwòrán àyíká iná Studio. Fà á láti gbé e; lo àwọn bọ́tìnì ọfà àti + tàbí −.", note:"Q1: agbára mọ́tò · X2: ìpèsè àkóso lọ́tọ̀ · Àwòṣe ìṣirò" },
  pcm: { title:"Real Studio circuit", close:"Close Q1", open:"Open Q1", start:"Start S1", stop:"Stop S0", trip:"Trip F1", resetTrip:"Reset F1", reset:"Reset", fit:"Fit di drawing", zoomIn:"Zoom in", zoomOut:"Zoom out", diagram:"Studio circuit preview. Drag or use arrow keys to move am; + and − dey zoom.", note:"Q1: motor power · X2: separate control supply · Na nominal model" },
} satisfies Record<Locale, Record<string,string>>;
const drawingNodes = ".schematic-component, .wire, [data-graphic-id], [data-annotation-id], .project-continuation-marker, .terminal-pin-markers";
const noop = () => {};

export function NativeStudioPreview({ locale, active }: {locale:Locale;active:boolean}) {
  const t = labels[locale];
  const [runtime,setRuntime] = useState(createNativeLandingRuntime);
  const [camera,setCamera] = useState<DrawingCamera>({center:{x:550,y:390},zoom:1});
  const [size,setSize] = useState({width:1100,height:780});
  const host = useRef<HTMLDivElement>(null);
  const drag = useRef<{x:number;y:number;camera:DrawingCamera}|null>(null);
  const runs = useMemo(()=>nativeLandingRuns(runtime),[runtime]);
  const symbols = useMemo(()=>new Map(runs.map(({componentId,evaluatedProperties})=>[componentId,evaluatedProperties])),[runs]);
  const motor = runs.find(({reference})=>reference==="M1");
  const coil = runs.find(({reference})=>reference==="KM1");
  const breaker = runtime.components.find(({id})=>id===nativeLandingRuntimeId("breaker"))?.properties.closed === true;
  const tripped = runtime.components.find(({id})=>id===nativeLandingRuntimeId("overload"))?.properties.tripped === true;
  const fit = () => {
    const node=host.current,svg=node?.querySelector<SVGSVGElement>("svg.schematic");
    if (!node || !svg || !node.clientWidth || !node.clientHeight) return;
    const viewport={width:node.clientWidth,height:node.clientHeight};
    const bounds=svgDrawingBounds(svg,drawingNodes);
    if (bounds) {setSize(viewport);setCamera({center:{x:bounds.x+bounds.width/2,y:bounds.y+bounds.height/2},zoom:Math.max(.0001,Math.min(2,(viewport.width-16)/Math.max(bounds.width,1),(viewport.height-16)/Math.max(bounds.height,1)))});}
  };
  useLayoutEffect(()=>{
    const node=host.current;if(!node)return;
    const observer=new ResizeObserver(fit);observer.observe(node);fit();
    void document.fonts.ready.then(()=>{if(node.isConnected)fit();});
    return ()=>observer.disconnect();
  },[]);
  useEffect(()=>{
    if(!active)return;
    const timer=window.setInterval(()=>setRuntime(current=>advanceCircuitClock(current,catalogById,0.1)),100);
    return ()=>window.clearInterval(timer);
  },[active]);
  const zoom=(factor:number)=>setCamera(current=>zoomDrawingAt(current,size,{x:size.width/2,y:size.height/2},Math.max(.0001,Math.min(2,current.zoom*factor))));
  return <section className="native-studio-preview floating-studio" aria-label={t.title} onKeyDown={event=>event.stopPropagation()}>
    <header><strong>{t.title}</strong><span>DOL · 7.5 kW</span>      <nav className="native-preview-camera" aria-label={t.diagram}>
        <button type="button" title={t.zoomOut} aria-label={t.zoomOut} onClick={()=>zoom(.8)}>−</button>
        <button type="button" title={t.fit} aria-label={t.fit} onClick={fit}>⛶</button>
        <button type="button" title={t.zoomIn} aria-label={t.zoomIn} onClick={()=>zoom(1.25)}>+</button>
      </nav></header>
    <div ref={host} className="native-preview-canvas" tabIndex={0} role="group" aria-label={t.diagram}
      onPointerDown={event=>{if(event.button!==0||(event.target as Element).closest("button"))return;drag.current={x:event.clientX,y:event.clientY,camera};event.currentTarget.setPointerCapture(event.pointerId);}}
      onPointerMove={event=>{const start=drag.current;if(start)setCamera({...start.camera,center:{x:start.camera.center.x-(event.clientX-start.x)/start.camera.zoom,y:start.camera.center.y-(event.clientY-start.y)/start.camera.zoom}});}}
      onPointerUp={()=>{drag.current=null;}} onPointerCancel={()=>{drag.current=null;}} onLostPointerCapture={()=>{drag.current=null;}}
      onKeyDown={event=>{if((event.target as Element).closest("button"))return;const delta=40/camera.zoom;if(["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","+","=","-","f","F"].includes(event.key))event.preventDefault();if(event.key==="+"||event.key==="=")zoom(1.25);else if(event.key==="-")zoom(.8);else if(event.key.toLowerCase()==="f")fit();else if(event.key.startsWith("Arrow"))setCamera(current=>({...current,center:{x:current.center.x+(event.key==="ArrowLeft"?-delta:event.key==="ArrowRight"?delta:0),y:current.center.y+(event.key==="ArrowUp"?-delta:event.key==="ArrowDown"?delta:0)}}));}}>
      <div className="native-preview-drawing" inert>
        {active && <Schematic document={nativeLandingSheet.document} symbolStates={symbols} selectedComponentId="" selectedWireId="" simulation={initialDolState()} wireMode={false} wireStart={null} onSelect={noop} onWireSelect={noop} onTerminalSelect={noop} freeView={cameraBounds(camera,size)} zoom={camera.zoom} />}
      </div>

    </div>
    <div className="native-preview-controls">
      <button type="button" data-native-action="breaker" aria-pressed={breaker} onClick={()=>setRuntime(current=>nativeLandingParameter(current,"breaker","closed",!breaker))}>{breaker?t.open:t.close}</button>
      <button type="button" data-native-action="start" onClick={()=>setRuntime(current=>nativeLandingPulse(current,"start"))}>{t.start}</button>
      <button type="button" data-native-action="stop" onClick={()=>setRuntime(current=>nativeLandingPulse(current,"stop"))}>{t.stop}</button>
      <button type="button" data-native-action="overload" aria-pressed={tripped} onClick={()=>setRuntime(current=>nativeLandingParameter(current,"overload","tripped",!tripped))}>{tripped?t.resetTrip:t.trip}</button>
      <button type="button" data-native-action="reset" onClick={()=>{setRuntime(createNativeLandingRuntime());fit();}}>{t.reset}</button>
    </div>
    <div className="native-preview-results" role="status" aria-live="polite" aria-atomic="true"><output data-native-result="coil">KM1 · {coil?.output.error??coil?.output.value}</output><output data-native-result="motor">M1 · {motor?.output.error??motor?.output.value}</output></div>
    <small>{t.note}</small>
  </section>;
}
