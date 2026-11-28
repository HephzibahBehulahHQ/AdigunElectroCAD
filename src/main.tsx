import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { StudioEntry } from "./app/StudioEntry";
import "./styles.css";
import "./layoutSafety.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <StudioEntry />
  </StrictMode>,
);
