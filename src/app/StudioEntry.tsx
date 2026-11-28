import { useEffect, useState } from "react";
import { App } from "./App";
import "./studioEntry.css";

const inStudio = () => /^(#studio|#lab|#cad)$/i.test(window.location.hash);

export function StudioEntry() {
  const [studio, setStudio] = useState(inStudio);
  const [started, setStarted] = useState(inStudio);

  useEffect(() => {
    const sync = () => {
      const next = inStudio();
      setStudio(next);
      if (next) setStarted(true);
    };
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  return <>
    <div className="studio-overview" hidden={studio}>
      <header className="studio-nav">
        <a href="#" className="studio-brand">Adigun<span>ElectroCAD</span></a>
        <a className="studio-pill" href="#studio">Simulator <span aria-hidden="true">→</span></a>
      </header>
      <main>
        <section className="studio-hero">
          <div className="studio-copy">
            <h1>Draw a circuit.<br /><span>See it respond.</span></h1>
            <p>AdigunElectroCAD Studio is an electrical CAD editor and industrial circuit simulator. Wire a starter, try a control sequence, and inspect what changes when you press Run.</p>
            <a className="studio-launch" href="#studio">Launch Studio <span aria-hidden="true">→</span></a>
          </div>
          <div className="studio-telemetry" aria-label="Illustration of a starter circuit, cycling through the start sequence">
            <div className="studio-preview-title">Motor starter · Animated preview</div>
            <div className="studio-diagram" aria-hidden="true">
              <div className="studio-node"><b>S1</b><span>START</span></div><i />
              <div className="studio-node"><b>KM1</b><span>CONTACTOR</span></div><i />
              <div className="studio-node"><b>M1</b><span>MOTOR</span></div>
            </div>
            <div className="studio-preview-note">Command → switching state → motor response</div>
          </div>
        </section>
        <section className="studio-guide" aria-label="Explore the studio">
          <article><h2>Draw and wire</h2><p>Pick a component, drop it on a sheet, then click two terminals to connect them. Change routing and conductor color in Properties.</p><a href="#studio">Open the canvas →</a></article>
          <article><h2>Run and inspect</h2><p>The engine reads the circuit’s connections and evaluates the supported device models. Run to see coils, contacts, and readings respond. Pause holds the runtime state, and Stop restores the design.</p><a href="#studio">Try the simulation controls →</a></article>
          <article><h2>Start with a project</h2><p>Open Projects → Engineering drawings for editable presets, including motor starters, sensor circuits, and dimensioned panel layouts.</p><a href="#studio">Explore the presets →</a></article>
        </section>
      </main>
    </div>
    {started && <div className="studio-viewport" hidden={!studio}>
      <a className="studio-back" href="#">← Back to Overview</a>
      <App />
    </div>}
  </>;
}
