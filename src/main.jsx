import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { AuthProviderContainer } from "./containers/AuthProviderContainer.jsx";
import { HubContainer } from "./containers/HubContainer.jsx";
import "./index.css";
import "./i18n";

// Dev-only preview: visit /?preview=1 (npm run dev) to view the AtharvAyur hub without the
// auth/quiz gates or a running backend. Data panels show empty/loading states offline.
// SECURITY: gated on `import.meta.env.DEV`, which Vite replaces with `false` in production
// builds, so neither `?preview=1` nor `VITE_LANDING_PREVIEW=true` can bypass auth in prod.
const isPreview =
  import.meta.env.DEV &&
  (new URLSearchParams(window.location.search).has("preview") ||
    import.meta.env.VITE_LANDING_PREVIEW === "true");

function Root() {
  if (!isPreview) return <App />;
  return (
    <AuthProviderContainer>
      <HubContainer userId="preview-user" onRestartOnboarding={() => {}} />
    </AuthProviderContainer>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <Root />
  </React.StrictMode>
);
