import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "@fontsource-variable/bricolage-grotesque/wght.css";
import "@fontsource/allison/latin-400.css";
import "@fontsource/atkinson-hyperlegible/400.css";
import "@fontsource/baskervville/latin-400-italic.css";
import "@fontsource/baskervville/latin-ext-400-italic.css";
import "@fontsource/atkinson-hyperlegible/700.css";
import "./styles/index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
