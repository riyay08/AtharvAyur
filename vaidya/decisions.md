# Design Decisions

- Entry mode: Step-by-step (user chose director; layout/functionality locked by blueprint)
- Genre: Operatic historical opulence → premium Ayurvedic wellness dashboard
- Director: Sanjay Leela Bhansali
- Film: **Primary anchor — Bajirao Mastani** (*Deewani Mastani* sequence / Aina Mahal); **Structural layer — Padmaavat**; **Nocturnal intimacy layer — Heeramandi**
- Niche: Elite health & wellness dashboard for Ayurvedic personal care (AtharvAyur @ atharvayur.ai)
- Pages: Overview, Daily Pulse, My Regimen, AI Consult, Progress Analytics, Profile
- Major page roles:
  - **Overview** — Mirror-hall command stage with central 3D biological jewel + orbital biometric court
  - **Daily Pulse** — Ritual chamber with looping medical animation altar + sub-15s check-in form
  - **My Regimen** — Horizontal darbar rows / calendar of therapies with completion rites
  - **AI Consult** — Conversational court: wide viewport + collapsible session archive wing
  - **Progress Analytics** — Miniature-painting timeline wall (30-day / 3-month / 6-month data arcs)
  - **Profile** — Portrait chamber with avatar placeholder and account sovereignty
- Image placeholders: Yes (avatar in Profile; optional atmospheric texture placeholders; Spline/HTML embed zones are functional, not decorative placeholders)
- Sub-agent delegation plan (optional): Phase 2 may delegate per-page scene exploration after site-wide SLB grammar is locked by lead agent

## Demo Uniqueness Audit

- Previous-work audit: **No prior AtharvAyur or comparable user demos found in workspace.** No `decisions.md`, storyboard, or build artifacts exist under `/Users/riyayadav/AtharvAyur/` beyond the cinematic-ui skill package itself.
- Recurring traits to avoid (industry + AI fallback templates):
  - Left-sidebar + top-bar SaaS shell
  - Equal three-column stat-card hero
  - Rounded pill cards on soft green gradient wellness backgrounds
  - Centered headline + single CTA above the fold
  - Generic dark-mode dashboard with 1px gray borders everywhere
  - Purple/blue "AI chat" gradient bubbles
  - Framer-template glassmorphism applied uniformly
  - Metric-dense clinical UI with no dominant visual scene
- Shell-ban list:
  - **Banned:** Persistent left sidebar navigation (use top darbar bar + mobile side-flap only, per blueprint)
  - **Banned:** Generic 2×2 or 3×3 equal card matrix as the primary hero composition on Overview
  - **Banned:** Pill-shaped stat chips in a horizontal metadata row
  - **Banned:** Full-width centered gradient hero with one headline and one button
  - **Banned:** Uniform border-radius card system across every page (SLB requires varied architectural framing)
  - **Banned:** Stock "calm green Ayurveda" palette without cinematic color segmentation
  - **Banned:** Chat UI that reads as default ChatGPT clone (gradient bubbles, centered logo, no spatial drama)
- Primary composition family: **Botanical monolith staging** — a single monumental central object (Spline biological chart / ritual animation embed) framed by symmetrically placed wellness modules, as if data lives inside a vaidya's herb mandala rather than a SaaS grid. *(User refinement: herbal/apothecary over castle/court metaphors.)*
- Why this family differs from the most recent output: No prior output exists; this family deliberately rejects the default health-dashboard card grid in favor of SLB's object-centered symmetry translated through Ayurvedic botanical materiality.
- Wireframe-level uniqueness test: If all color, type, and ornament were stripped to wireframe, AtharvAyur should still read as **central monolith + symmetric flanking modules + horizontal herb-scroll rows**, not as sidebar-nav + card grid. The Overview's wireframe must read as "living organism with orbiting wellness signals," not "dashboard with widgets."

## Research Notes

### Research Boundary
- Film research is observational input, not a spec: Bhansali's films are studied for symmetry, color segmentation, mirror/material logic, and pacing — not copied as literal Rajput/Mughal UI chrome or costume decoration pasted onto buttons.
- What is being translated into web language:
  - Deewani Mastani ivory/gold/rose soft light → saffron/turmeric wellness warmth in data surfaces
  - Padmaavat miniature-painting symmetry → botanical-border chart frames and analytics panels
  - Heeramandi hand-blended pigment walls → herbal wash surfaces, leaf-lattice overlays (not stone arches)
  - SLB symmetry and color segmentation → preserved; castle/mirror/court vocabulary → replaced with apothecary, garden, manuscript, and dried-herb materiality
  - Color-as-identity → distinct palette zones per page role (not one flat theme token set)
- What must not be flattened into product-template logic:
  - Literal film costumes, character names, or song-title UI copy
  - Ornate decoration without functional hierarchy
  - Baroque motion on every hover (restraint is part of SLB's recent refinement — Padmaavat, Heeramandi)
  - Treating the dashboard as a movie poster instead of a working medical/wellness tool

### Research Sources
- Director source: [The World According to Sanjay Leela Bhansali](https://www.filmcompanion.in/features/httpswwwfilmcompanioninfeaturesthe-world-according-to-sanjay-leela-bhansali) — Film Companion (color-as-feeling, wall contrast logic, god's-eye symmetry)
- Film source: [Cinematographer Sudeep Chatterjee On Creating The 'Bhansali Look' For Padmaavat And Bajirao Mastani](https://www.filmcompanion.in/features/cinematographer-sudeep-chattejee-sanjay-leela-bhansali-movies-padmaavat-bajirao-mastani) — Film Companion (graphic symmetry, Indian miniature painting influence, Gaganendranath Tagore reference)
- Secondary analysis: [Padmaavat look: Sudeep Chatterjee behind the scenes](https://scroll.in/reel/866569/shooting-padmaavat-many-lights-cameras-and-the-action-that-went-into-the-films-visual-beauty) — Scroll.in (muted amber/red, wide-angle close-ups for grandeur, reflective Deewani Mastani lighting)
- Niche source 1: [Ayurveda Dashboard Design — Figma Community](https://www.figma.com/community/file/1621467407436354723/ayurveda-dashboard-design) — calm clinical Ayurveda doctor dashboard (borrow workflow clarity, reject generic minimal green)
- Niche source 2: [Yogwe App case study](https://www.gauthammukesh.com/yogwe-casestudy-1) — guidance-first wellness, reduced cognitive load (borrow ritual simplicity for Daily Pulse, reject generic card components)

### Film Palette (herbal-forward revision)
- Primary: **Turmeric gold** `#D4A017` / **saffron ember** `#E8743B` — SLB warmth via Ayurvedic pigments; primary actions, active nav, wellness-positive states
- Secondary: **Sandalwood ivory** `#F5EDE0` / **rose-petal mist** `#E8B4A8` — Deewani Mastani soft light via botanical tones; surfaces, headers, gentle backgrounds
- Herbal greens: **Neem leaf** `#3D5A45` / **tulsi** `#5C7A5A` / **moss wash** `#6B7F5E` — living plant depth; balance indicators, secondary nav, form backgrounds
- Accent: **Peacock teal** `#1F6F78` / **mineral indigo** `#2E4057` — Deewani peacock + night herbal infusions; data emphasis, biological balance
- Shadow: **Warm kohl** `#2A1F18` / **charcoal bark** `#1E1814` — not pure black; root/soil depth for legibility
- Text: **Manuscript charcoal** `#2A211C` on light surfaces; **ivory ink** `#F5F0E8` on dark panels

### Director Signatures
1. **Graphic symmetry & god's-eye framing** — Top-down or frontal symmetric arrangements; the viewer's eye is guided to one central drama. *Web translation:* Overview centers the Spline embed; Daily Pulse centers the ritual form; Analytics uses balanced dual-chart compositions.
2. **Color segmentation as narrative code** — Walls, costumes, and architecture share a coordinated palette that signals identity and emotional state (Chittor amber vs Khilji shadow; Heeramandi blended jewel walls). *Web translation:* Each major page role gets a dominant color chapter while sharing structural DNA — not one interchangeable card color.
3. **Mirror, filigree, and miniature layering** — Aina Mahal reflections; Mughal filigree arches; Indian miniature painting's abstract, layered storytelling (Sudeep Chatterjee / BN Goswamy influence). *Web translation:* Subtle lattice overlays, arch-framed embed containers, duplicated faint reflections behind the 3D centerpiece — never literal mirror UI chrome on every button.

### Film Translation Notes
- Framing: Frontal, symmetrical, object-centered. Wide-angle "grandness" even in detail views — biometric modules feel like court witnesses, not shrink-wrapped widgets.
- Rhythm: Operatic crescendo on Overview (spectacle → data → schedule feed); intimate chamber rhythm on Daily Pulse; horizontal procession rows on My Regimen; sustained dialogue void on AI Consult; archival wall density on Analytics.
- Lighting: Soft rose-gold key light on wellness-positive zones; deeper bronze/smoke in analytics and night-mode panels; avoid flat uniform brightness — use radial warmth behind the central embed (Deewani Mastani chandelier logic).
- Space: Generous vertical breathing room between "acts"; architecture (nav, arch frames, section dividers) consumes space intentionally — SLB sets are not cramped SaaS density.
- Materiality: Hand-painted texture sensibility — subtle grain, fresco-like surface variation, enamel floor logic (Heeramandi) translated as refined border insets and inset panels; silk/sheen on hover states, not plastic gloss.
- What should stay ambiguous or restrained:
  - No literal Bollywood ornament spam on every input
  - Motion: one heavy interaction per page max (Phase 3 rule); SLB recent work (Padmaavat, Heeramandi) is more tasteful than early Devdas baroque
  - Director/film names never appear in user-facing UI

### Niche References
- URL: https://www.figma.com/community/file/1621467407436354723/ayurveda-dashboard-design
- URL: https://www.gauthammukesh.com/yogwe-casestudy-1

### Reference Decomposition
- Reference A (Ayurveda Figma dashboard) contributes: patient-overview workflow clarity, appointment/schedule feed logic, calm hierarchy for clinical tasks
- Reference B (Yogwe case study) contributes: guidance-first copy tone, sub-15s ritual UX for Daily Pulse, expressive non-generic components for state tracking
- Reference C (SLB film corpus — Deewani Mastani / Padmaavat / Heeramandi) contributes: symmetry, color chapters, mirror/monolith staging, material richness, architectural framing
- What will not be copied:
  - Generic green minimal Ayurveda palette from Figma community templates
  - Yogwe's specific component shapes or brand identity
  - Literal film set decoration, character iconography, or song-sequence UI mimicry
  - asklepios-style clinical SaaS card density as the dominant shell

### Optional Reference Site Analysis
- Section map: Blueprint locked — Overview (header + 3D embed + biometric grid + schedule), Daily Pulse (animation + form + tip), My Regimen (calendar rows), AI Consult (chat + sessions panel), Progress Analytics (multi-period charts), Profile (account chamber)
- Interaction inventory: History picker (7-day retroactive load), mutually exclusive toggles, semantic slider, hydration counter, regimen checkboxes + expand, chat send + session resume, chart period switching, mobile nav drawer
- Background techniques: Radial amber glow behind central embed; subtle lattice/filigree overlay; fresco grain; no full-page video backgrounds
- Color and type cues: Warm manuscript palette above; serif display authority for greetings/headers; clean sans for data and form labels (Phase 2 will lock exact pairings via DNA index)

---

## Blueprint Acknowledgment (Locked Functionality)

The following are **fixed by user specification** and will not be redesigned in Phase 1–3:

| Page | Locked structure |
|------|------------------|
| Global Nav | Top bar → mobile side-flap drawer; links: Overview, Daily Pulse, My Regimen, AI Consult, Progress Analytics, Profile |
| Overview | Conditional greeting header + date + AI insight; central Spline/HTML embed; surrounding biometric cards (sleep, hydration, balance); upcoming schedule feed |
| Daily Pulse | Top 3D animation embed; 7-day history picker with retroactive load; sleep/digestion/energy/movement/hydration trackers; Log check-in + Ayurvedic tip |
| My Regimen | Grid/calendar of horizontal clickable rows with checkboxes + expansion for instructions |
| AI Consult | 80vh chat viewport; user right / AI left; sticky bottom input; collapsible Past Sessions panel |
| Progress Analytics | Line + bar charts; 30-day / 3-month / 6-month periods; correlation with biological baseline |
| Profile | Account/settings chamber (avatar placeholder enabled) |

**Open to cinematic direction:** color system, typography, spacing rhythm, material surfaces, motion, atmospheric layers, page-specific signature compositions, and how SLB grammar wraps the locked layouts.

---

## Phase 1 Director Lock — Rationale

**Sanjay Leela Bhansali** is locked per user direction.

**Film stack:**
- **Deewani Mastani (Bajirao Mastani, 2015)** — Primary emotional source for the Overview centerpiece: Aina Mahal's mirror hall, ivory drapes, golden chandelier warmth, peacock accent, the feeling of one radiant object holding the entire court's attention. Maps directly to the Spline biological chart as the "Mastani in the darbar."
- **Padmaavat (2018)** — Structural and palette authority: muted amber/vermillion royalty, graphic symmetry, Indian miniature painting layers for Analytics and data framing; wide-angle grandeur for module scale.
- **Heeramandi (2024)** — Nocturnal operational depth: Mughal courtyard architecture, filigree arches, hand-blended jewel walls, mirror-clad dance halls for AI Consult and Profile intimacy; proves SLB's evolved restraint — opulent but not garish.

This trilogy gives AtharvAyur a **distinct wireframe identity** (mirror-hall monolith + symmetric court + horizontal darbar rows) that cannot be confused with generic wellness SaaS or the previously suggested Villeneuve clinical minimalism.

---

## Next Step

Phase 1 complete. **Await user approval to enter Phase 2: Storyboard** (`storyboard.md`) — site-wide SLB cinematic grammar, per-page scene theses, and irreplaceable signature compositions for all six page roles.
