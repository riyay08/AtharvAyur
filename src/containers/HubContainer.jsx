import { useEffect, useState } from "react";

import { useGeolocation } from "../viewmodels/useGeolocation.js";
import { GlassStyles, PF_BACKGROUNDS } from "../views/hub/HubGlass.jsx";
import { HubNavBar } from "../views/hub/HubNavBar.jsx";
import { HubDashboard } from "../views/hub/HubDashboard.jsx";
import { HubDailyPulse } from "../views/hub/HubDailyPulse.jsx";
import { HubRegimen } from "../views/hub/HubRegimen.jsx";
import { HubConsult } from "../views/hub/HubConsult.jsx";
import { HubAnalytics } from "../views/hub/HubAnalytics.jsx";
import { HubProfile } from "../views/hub/HubProfile.jsx";

const FONT_LINKS = [
  { rel: "preconnect", href: "https://fonts.googleapis.com" },
  { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
  {
    rel: "stylesheet",
    href: "https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Cormorant+Garamond:wght@400;600&display=swap",
  },
];

function useHubFonts() {
  useEffect(() => {
    const nodes = FONT_LINKS.map((attrs) => {
      const l = document.createElement("link");
      Object.entries(attrs).forEach(([k, v]) => {
        l[k] = v;
      });
      document.head.appendChild(l);
      return l;
    });
    return () => nodes.forEach((n) => n.remove());
  }, []);
}

/**
 * Post-onboarding wellness hub, styled in the AtharvAyur aesthetic. Drop-in
 * replacement for ChatShellContainer — same props, same auth/quiz gates in
 * front of it (see App.jsx). All feature panels wire to the existing
 * ViewModels; no backend logic lives here.
 *
 * @param {{ userId?: string | null, onRestartOnboarding?: () => void }} props
 */
export function HubContainer({ userId, onRestartOnboarding }) {
  useHubFonts();
  const { geoStatus, lat, lon } = useGeolocation();
  const [active, setActive] = useState("dashboard");

  return (
    <div className="pf-root">
      <GlassStyles />
      <div className="pf-app-bg" style={{ background: PF_BACKGROUNDS.app }} aria-hidden="true" />
      <div className="pf-app-scrim" aria-hidden="true" />
      <div className="pf-app-main">
        <HubNavBar active={active} onNavigate={setActive} />

        {active === "dashboard" && <HubDashboard userId={userId} />}
        {active === "pulse" && (
          <HubDailyPulse userId={userId} latitude={lat} longitude={lon} geoStatus={geoStatus} />
        )}
        {active === "regimen" && <HubRegimen userId={userId} />}
        {active === "consult" && <HubConsult userId={userId} latitude={lat} longitude={lon} />}
        {active === "analytics" && <HubAnalytics userId={userId} />}
        {active === "profile" && (
          <HubProfile userId={userId} onRestartOnboarding={onRestartOnboarding} />
        )}
      </div>
    </div>
  );
}
