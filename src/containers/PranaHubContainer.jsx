import { useEffect, useState } from "react";

import { useGeolocation } from "../viewmodels/useGeolocation.js";
import { GlassStyles, PF_BACKGROUNDS } from "../views/pranaflow/PranaGlass.jsx";
import { PranaNavBar } from "../views/pranaflow/PranaNavBar.jsx";
import { PranaDashboard } from "../views/pranaflow/PranaDashboard.jsx";
import { PranaDailyPulse } from "../views/pranaflow/PranaDailyPulse.jsx";
import { PranaRegimen } from "../views/pranaflow/PranaRegimen.jsx";
import { PranaConsult } from "../views/pranaflow/PranaConsult.jsx";
import { PranaAnalytics } from "../views/pranaflow/PranaAnalytics.jsx";
import { PranaProfile } from "../views/pranaflow/PranaProfile.jsx";

const FONT_LINKS = [
  { rel: "preconnect", href: "https://fonts.googleapis.com" },
  { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
  {
    rel: "stylesheet",
    href: "https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Cormorant+Garamond:wght@400;600&display=swap",
  },
];

function usePranaFonts() {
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
 * Post-onboarding wellness hub, styled in the PranaFlow aesthetic. Drop-in
 * replacement for ChatShellContainer — same props, same auth/quiz gates in
 * front of it (see App.jsx). All feature panels wire to the existing
 * ViewModels; no backend logic lives here.
 *
 * @param {{ userId?: string | null, onRestartOnboarding?: () => void }} props
 */
export function PranaHubContainer({ userId, onRestartOnboarding }) {
  usePranaFonts();
  const { geoStatus, lat, lon } = useGeolocation();
  const [active, setActive] = useState("dashboard");

  return (
    <div className="pf-root">
      <GlassStyles />
      <div className="pf-app-bg" style={{ background: PF_BACKGROUNDS.app }} aria-hidden="true" />
      <div className="pf-app-scrim" aria-hidden="true" />
      <div className="pf-app-main">
        <PranaNavBar active={active} onNavigate={setActive} />

        {active === "dashboard" && <PranaDashboard userId={userId} />}
        {active === "pulse" && (
          <PranaDailyPulse userId={userId} latitude={lat} longitude={lon} geoStatus={geoStatus} />
        )}
        {active === "regimen" && <PranaRegimen userId={userId} />}
        {active === "consult" && <PranaConsult userId={userId} latitude={lat} longitude={lon} />}
        {active === "analytics" && <PranaAnalytics userId={userId} />}
        {active === "profile" && (
          <PranaProfile userId={userId} onRestartOnboarding={onRestartOnboarding} />
        )}
      </div>
    </div>
  );
}
