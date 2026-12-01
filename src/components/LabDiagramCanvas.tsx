import { useEffect, useRef, useState, type ReactNode } from "react";

type View = { x: number; y: number; zoom: number };
const actualSize: View = { x: 0, y: 0, zoom: 1 };

export function LabDiagramCanvas({ width, height, children }: { width: number; height: number; children: ReactNode }) {
  const surface = useRef<HTMLElement>(null);
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  const space = useRef(false);
  const [view, setView] = useState(actualSize);
  const [panning, setPanning] = useState(false);

  const fit = () => {
    const bounds = surface.current?.getBoundingClientRect();
    if (bounds) setView({ x: 0, y: 0, zoom: Math.min(4, Math.max(.2, Math.min((bounds.width - 48) / width, (bounds.height - 160) / height))) });
  };

  useEffect(() => {
    const canvas = surface.current;
    if (!canvas) return;
    const zoomAtPointer = (event: WheelEvent) => {
      event.preventDefault();
      const bounds = canvas.getBoundingClientRect();
      const x = event.clientX - bounds.left - bounds.width / 2;
      const y = event.clientY - bounds.top - bounds.height / 2;
      setView(current => {
        const zoom = Math.max(.2, Math.min(4, current.zoom * Math.exp(-event.deltaY * .002)));
        const ratio = zoom / current.zoom;
        return { zoom, x: x - (x - current.x) * ratio, y: y - (y - current.y) * ratio };
      });
    };
    canvas.addEventListener("wheel", zoomAtPointer, { passive: false });
    return () => canvas.removeEventListener("wheel", zoomAtPointer);
  }, []);

  const major = 20 * view.zoom * 2 ** Math.max(0, Math.ceil(Math.log2(.6 / view.zoom)));
  const minor = major / 2;
  const minorOpacity = Math.max(0, Math.min(1, (10 * view.zoom - 5) / 5));
  return <figure ref={surface} className="lab-diagram-panel" tabIndex={0} aria-label="Experiment canvas"
    data-panning={panning || undefined}
    style={{ backgroundSize: major + "px " + major + "px, " + minor + "px " + minor + "px",
      backgroundPosition: "calc(50% + " + view.x + "px) calc(50% + " + view.y + "px)",
      backgroundImage: "radial-gradient(var(--grid) .85px, transparent .85px), radial-gradient(color-mix(in srgb, var(--grid) " + (minorOpacity * 45) + "%, transparent) .55px, transparent .55px)" }}
    onKeyDown={event => {
      if (event.target !== event.currentTarget) return;
      if (event.code === "Space") { event.preventDefault(); space.current = true; }
      if (event.key.toLowerCase() === "f") { event.preventDefault(); fit(); }
    }}
    onKeyUp={event => { if (event.code === "Space") space.current = false; }}
    onBlur={() => { space.current = false; }}
    onPointerDown={event => {
      if ((event.target as Element).closest("button")) return;
      event.currentTarget.focus({ preventScroll: true });
      if (event.button !== 1 && !(event.button === 0 && space.current)) return;
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
      drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
      setPanning(true);
    }}
    onPointerMove={event => {
      const start = drag.current;
      if (start?.id !== event.pointerId) return;
      const dx = event.clientX - start.x, dy = event.clientY - start.y;
      drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
      setView(current => ({ ...current, x: current.x + dx, y: current.y + dy }));
    }}
    onLostPointerCapture={() => { drag.current = null; setPanning(false); }}>
    <div className="lab-diagram-content" style={{ width, height, transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})` }}>{children}</div>
    <div className="lab-camera-hud">
      <button type="button" onClick={() => setView(actualSize)} aria-label="Reset diagram zoom to 100 percent">{Math.round(view.zoom * 100)}%</button>
      <button type="button" onClick={fit} aria-label="Fit laboratory diagram" title="Fit diagram (F)">⛶</button>
    </div>
  </figure>;
}
