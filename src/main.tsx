import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { registerSW } from "virtual:pwa-register";
import "@fontsource-variable/archivo/standard.css";

import App from "./app";

// Show a new version as soon as it takes over from the one that served this
// page. The plugin starts listening only after the page has loaded, which misses
// updates that finish sooner.
if (navigator.serviceWorker?.controller) {
  navigator.serviceWorker.addEventListener(
    "controllerchange",
    () => location.reload(),
    { once: true },
  );
}
registerSW({ onNeedReload: () => {} });

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
