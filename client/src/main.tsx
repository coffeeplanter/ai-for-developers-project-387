import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { App } from "./App";
import { client } from "./api/client.gen";
import "./index.css";

// Relative URLs keep requests on the same origin, so the Vite dev proxy
// forwards /api to the server without any hardcoded host.
client.setConfig({ baseUrl: "" });

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
