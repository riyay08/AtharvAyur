/**
 * AtharvAyur "refringent glass block" primitives.
 *
 * Ported from the original design. The original referenced four background
 * PNGs in /public that don't ship with this repo; to keep the aesthetic intact
 * without broken images we render the same layered structure but back each
 * surface with a CSS gradient. Drop real PNGs into /public and swap the
 * gradients back if desired.
 */

/** Gradient fallbacks standing in for the design's background PNGs. */
export const PF_GRADIENTS = {
  app: "radial-gradient(120% 120% at 50% 0%, #2a2d26 0%, #1F211C 45%, #161616 100%)",
  panel: "linear-gradient(150deg, rgba(111,98,81,0.20), rgba(31,33,28,0.35) 60%, rgba(22,22,22,0.55))",
  logBtn: "linear-gradient(150deg, #6F6251 0%, #474237 60%, #1F211C 100%)",
  tip: "linear-gradient(150deg, #474237 0%, #2a2d26 60%, #161616 100%)",
};

/**
 * Real background images (in /public) layered over the gradient fallback. If an
 * image ever fails to load, the gradient behind it still renders.
 */
export const PF_BACKGROUNDS = {
  app: `url("/app-bg.png") center top / cover no-repeat, ${PF_GRADIENTS.app}`,
  panel: `url("/dashboard-panel-bg.png") center / cover no-repeat, ${PF_GRADIENTS.panel}`,
  logBtn: `url("/log-checkin-bg.png") center / cover no-repeat, ${PF_GRADIENTS.logBtn}`,
  tip: `url("/tip-of-day-bg.png") center / cover no-repeat, ${PF_GRADIENTS.tip}`,
};

export function GlassStyles() {
  return (
    <style>{`
      .pf-root {
        --platinum: #EDEAE5;
        --timberwolf: #DBD4CC;
        --deep-taupe: #6F6251;
        --dark-lava: #474237;
        --underworld: #1F211C;
        --dark-void: #161616;
        --ivory: var(--platinum);
        --bronze: var(--deep-taupe);
        --bronze-dim: var(--dark-lava);
        --ink: var(--underworld);
        --ink-deep: var(--dark-void);
        --accent-light: var(--timberwolf);
        --accent-mid: var(--deep-taupe);
        --accent-dark: var(--dark-lava);
        position: relative;
        font-family: 'Inter', system-ui, sans-serif;
        min-height: 100vh;
        color: var(--platinum);
        overflow-x: hidden;
      }
      .pf-app-bg {
        position: fixed;
        inset: 0;
        z-index: 0;
        pointer-events: none;
      }
      .pf-app-scrim {
        position: fixed;
        inset: 0;
        background: linear-gradient(180deg, rgba(22,22,22,0.18) 0%, rgba(31,33,28,0.32) 50%, rgba(22,22,22,0.42) 100%);
        z-index: 1;
        pointer-events: none;
      }
      .pf-app-main { position: relative; z-index: 2; }
      .font-display { font-family: 'Cormorant Garamond', serif; }
      .liquid-glass {
        position: relative;
        background: linear-gradient(150deg, rgba(237,234,229,0.06), rgba(219,212,204,0.02) 60%);
        backdrop-filter: blur(4px);
        -webkit-backdrop-filter: blur(4px);
        border-radius: 16px;
        box-shadow:
          inset 0 1px 0 rgba(237,234,229,0.10),
          inset 0 -12px 20px -14px rgba(0,0,0,0.55),
          0 10px 30px -12px rgba(0,0,0,0.55);
      }
      .liquid-glass::before {
        content: "";
        position: absolute;
        inset: 0;
        border-radius: inherit;
        padding: 1.5px;
        background: linear-gradient(135deg, var(--timberwolf) 0%, rgba(237,234,229,0.10) 35%, var(--deep-taupe) 70%, var(--dark-lava) 100%);
        opacity: 0.55;
        -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
        -webkit-mask-composite: xor;
        mask-composite: exclude;
        pointer-events: none;
      }
      .liquid-glass-glow::after {
        content: "";
        position: absolute;
        inset: -1px;
        border-radius: inherit;
        box-shadow: 0 0 26px 2px rgba(111,98,81,0.22);
        pointer-events: none;
        animation: pf-glow 3.4s ease-in-out infinite;
      }
      @keyframes pf-glow { 0%, 100% { opacity: 0.55; } 50% { opacity: 1; } }
      .pf-nav-bar {
        position: sticky;
        top: 0;
        z-index: 110;
        background: linear-gradient(120deg, rgba(71,66,55,0.55), rgba(31,33,28,0.92) 60%);
        backdrop-filter: blur(24px);
        -webkit-backdrop-filter: blur(24px);
        border-bottom: 1px solid rgba(219,212,204,0.18);
      }
      .pf-menu-btn { position: relative; z-index: 120; cursor: pointer; }
      .pf-drawer-overlay { z-index: 100; }
      .pf-drawer-panel { transition: transform 300ms cubic-bezier(0.22,1,0.36,1); z-index: 101; }
      .pf-drawer-content { position: relative; z-index: 2; }
      .pf-nav-item { cursor: pointer; position: relative; z-index: 2; width: 100%; text-align: left; }
      .pf-panel-glass { position: relative; overflow: hidden; }
      .pf-panel-glass__bg { position: absolute; inset: 0; z-index: 0; }
      .pf-panel-glass__scrim {
        position: absolute; inset: 0;
        background: linear-gradient(160deg, rgba(22,22,22,0.42) 0%, rgba(31,33,28,0.55) 100%);
        z-index: 1; pointer-events: none;
      }
      .pf-panel-glass__inner { position: relative; z-index: 2; height: 100%; }
      .pf-log-btn {
        position: relative; overflow: hidden;
        border: 1px solid rgba(219,212,204,0.22);
        box-shadow: 0 8px 24px -8px rgba(0,0,0,0.55);
        transition: transform 180ms ease, box-shadow 180ms ease;
      }
      .pf-log-btn:hover { transform: translateY(-1px); box-shadow: 0 12px 28px -8px rgba(0,0,0,0.65); }
      .pf-log-btn:disabled { opacity: 0.7; cursor: default; transform: none; }
      .pf-log-btn__bg { position: absolute; inset: 0; z-index: 0; }
      .pf-log-btn__scrim {
        position: absolute; inset: 0;
        background: linear-gradient(180deg, rgba(22,22,22,0.38) 0%, rgba(31,33,28,0.62) 100%);
        z-index: 1; transition: background 180ms ease;
      }
      .pf-log-btn:hover .pf-log-btn__scrim {
        background: linear-gradient(180deg, rgba(22,22,22,0.28) 0%, rgba(31,33,28,0.52) 100%);
      }
      .pf-log-btn__label { position: relative; z-index: 2; text-shadow: 0 1px 10px rgba(0,0,0,0.75); }
      .pf-tip-block {
        position: relative; overflow: hidden;
        border: 1px solid rgba(219,212,204,0.22);
        border-radius: 16px;
        box-shadow: 0 8px 24px -8px rgba(0,0,0,0.55);
      }
      .pf-tip-block__bg { position: absolute; inset: 0; z-index: 0; }
      .pf-tip-block__scrim {
        position: absolute; inset: 0;
        background: linear-gradient(160deg, rgba(22,22,22,0.40) 0%, rgba(31,33,28,0.58) 100%);
        z-index: 1; pointer-events: none;
      }
      .pf-tip-block__content { position: relative; z-index: 2; padding: 1rem; }
      .pf-tip-block__content p { text-shadow: 0 1px 8px rgba(0,0,0,0.65); }
      .pf-scrollbar::-webkit-scrollbar { width: 8px; height: 8px; }
      .pf-scrollbar::-webkit-scrollbar-thumb { background: rgba(111,98,81,0.40); border-radius: 4px; }
      .pf-tile-btn { transition: transform 180ms ease, background 180ms ease; }
      .pf-tile-btn:hover { transform: translateY(-2px); }
      .pf-slide-down { animation: pf-slidedown 260ms ease forwards; overflow: hidden; }
      @keyframes pf-slidedown { from { max-height: 0; opacity: 0; } to { max-height: 400px; opacity: 1; } }
      .pf-range { width: 100%; accent-color: #6F6251; }
    `}</style>
  );
}

/** Basic glass surface. */
export function Glass({ as: Tag = "div", className = "", glow = false, children, ...rest }) {
  return (
    <Tag className={`liquid-glass ${glow ? "liquid-glass-glow" : ""} ${className}`} {...rest}>
      {children}
    </Tag>
  );
}

/** Glass surface with a layered background + scrim (used for dashboard panels). */
export function PanelGlass({ className = "", innerClassName = "", children, ...rest }) {
  return (
    <Glass className={`pf-panel-glass ${className}`} {...rest}>
      <div className="pf-panel-glass__bg" style={{ background: PF_BACKGROUNDS.panel }} aria-hidden="true" />
      <div className="pf-panel-glass__scrim" aria-hidden="true" />
      <div className={`pf-panel-glass__inner ${innerClassName}`}>{children}</div>
    </Glass>
  );
}
