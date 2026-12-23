import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import "./index.css";
import App from "./App";
import CrashScreen from "./components/CrashScreen";
import { AppProvider } from "./context/AppContext";
import { initPwa } from "./services/pwa";

initPwa();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <CrashScreen><AppProvider><App /></AppProvider></CrashScreen>
  </StrictMode>,
);
