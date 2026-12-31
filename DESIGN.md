# DESIGN.md — `nunopassos.eu` Design System & Brand Source of Truth

> **Purpose:** Single source of truth for visual design, brand identity, hierarchy, verbal standards, and compliance guardrails across `nunopassos.eu`. Edit this file when evolving the system; all UI, data visualizations, print outputs, and social cards mirror these rules across `src/styles/tokens.css`, `src/styles/base.css`, `src/styles/components.css`, `src/styles/print.css`, and `scripts/generate-og-cards.ts`.

---

## 1. Brand Identity & Non-Negotiable Guardrails

- **Archetype — *Architectural Monolith + Principal Desk*:** Unmistakably human-accountable principal leadership (`Nuno Passos`, Portugal Desk) backed by institutional-grade primary-source reference systems and private on-device planning tools.
- **Pure Wordmark Identity (`NUNO PASSOS`):**
  - Wordmark-only everywhere — no monogram or standalone logo mark.
  - Header/Footer/OG/Print wordmark: Tracked uppercase geometric sans (`NUNO PASSOS` + subtle hairline divider + dynamic `PT / EU Reference` in pre-registration mode or `PT / EU Advisory` in registered mode; `PT / EU` in footer).
  - Browser icon (`public/favicon.svg`): Minimal non-logo obsidian square (`rx="2"`) with a single crisp white horizontal datum rule matching the site's eyebrow datum mark.
- **Voice & Anti-Jargon Rules:**
  - Plain, executive English first; Portuguese statutory terms appear in parentheses only where helpful (e.g., *deposit contract (CPCV)*, *binding loan offer (FINE)*).
  - Accountable first-person Principal voice on `/about/`, `/contact/`, and Briefing verification signoffs; calm institutional clarity inside Planner, Live Rules (`/pulse/`), and Playbook (`/framework/`).
  - **No engineering/AI-audit jargon** in client-facing copy (never write *"Epistemic Standard"*, *"deterministic browser-local"*, *"Ground-Truth"*, *"Swimlane"*, or *"Endpoints"* in primary UI; use *"Law vs. Market Practice"*, *"Private · Runs on your device"*, *"Cross-Border Briefings"*, *"Origin-to-Closing Sequence"*).
  - **No Portuguese visual clichés** and **no surname wordplay** (never play on "Passos").
- **Compliance & Privacy Guardrails (`src/config/site.ts`):**
  - Controlled via `mode: 'pre-registration' | 'registered'`.
  - Pre-registration reflects exact sequencing: **Banco de Portugal credit intermediation registration (`DL 81-C/2017`, target non-exclusive multi-bank `ICV`) in progress**; licensed real estate brokerage (`Lei 15/2013` / AMI) handled strictly via independent IMPIC-licensed partner agencies (or a later phase).
  - Registered `ICV` mode obeys **`DL 81-C/2017 Art. 53.º–54.º`**: never market ICV credit intermediation as *"independent"*; display full contracted lender panel and upfront bank-remuneration disclosure (€0 borrower fee).
  - Preserve all four statutory boundaries: Credit (`DL 81-C/2017`), Real Estate (`Lei 15/2013`), Insurance (`Lei 7/2019`), and Legal Acts (`Lei 10/2024`).
  - Zero tracking cookies, zero on-site analytics scripts (search visibility via zero-script Google Search Console / Bing Webmaster verification only), zero external font CDNs, zero embedded AI chatbot, and `<meta name="referrer" content="no-referrer" />`. Theme preference (`np-theme`) uses browser-local `localStorage`; optional Planner-to-Contact brief handoff uses ephemeral `sessionStorage` (`np_planner_brief`) cleared upon copy/send or tab close.

---

## 2. Color & Surface Architecture (Architectural Monolith Monochrome)

Chrome, navigation, eyebrows, primary buttons, and editorial prose are **calibrated cool-mineral monochrome**. Color is rationed strictly for **interactive links (Deep Atlantic Cobalt)** and **semantic status signals** (rates, statutory status, DSTI stress thresholds).

### Surface & Ink Tokens (`src/styles/tokens.css`)

| Role | CSS Token | Light Mode (Default) | Dark Mode (`[data-theme="dark"]`) |
| :--- | :--- | :--- | :--- |
| Primary Canvas | `--bg-canvas` | `#FFFFFF` | `#050608` |
| Elevated Card / Surface | `--bg-surface` | `#FFFFFF` | `#12161E` |
| Alternating Section Band / Header Band | `--bg-subtle` | `#F6F7F9` | `#0C0F14` |
| Inset / Hover Surface | `--bg-inset` | `#ECEFF3` | `#1B202B` |
| Inverted Anchor Band / Principal Card | `--bg-invert` | `#090B0E` (Masthead: `#000000`) | `#12161E` |
| Hairline Border | `--border` | `#E3E7ED` | `#232936` |
| Strong Structural Border | `--border-strong` | `#C8CFD9` | `#343C4C` |
| Primary Ink | `--ink-primary` | `#0B0E13` | `#F7F9FB` |
| Secondary Ink (Body / Decks) | `--ink-secondary` | `#434C59` | `#A1AAB7` |
| Muted Ink (Metadata / Eyebrows / Citations) | `--ink-muted` | `#586270` (WCAG AA 6.0:1) | `#8E98A6` (WCAG AA 6.9:1) |
| Primary Action Fill / Ink | `--btn-primary-bg` / `--btn-primary-ink` | `#0B0E13` / `#FFFFFF` | `#FFFFFF` / `#0B0E13` |
| Interactive Link & Focus Accent | `--accent` | **`#0A47A9` (Deep Atlantic Cobalt — WCAG AAA 8.4:1)** | **`#4DA3FF` (WCAG AAA 7.9:1)** |

### Architectural Geometry Tokens (`src/styles/tokens.css`)

- **Tight Precision Corners (No Bubbly Consumer Pills):**
  - `--radius-sm: 3px` (badges, nav items, SignalBar pills, form controls)
  - `--radius-pill: 4px` (primary/secondary buttons, theme toggle, action chips)
  - `--radius-md: 6px` (cards, tables, diagram frames, Principal card)
  - `--radius-lg: 8px` (outer hero/route-finder containers)
  - Full circular radii (`50%` / `999px`) are reserved strictly for status indicator dots and continuous progress bars.

### Semantic Status Tokens (Strictly Reserved for Meaning — WCAG 2.1 AA)

| Meaning | Light FG / BG | Dark FG / BG | Typical Usage |
| :--- | :--- | :--- | :--- |
| **OK / In Force / Pass** | `#006B47` / `#E7F6F0` | `#12C48B` / `rgba(18,196,139,0.13)` | Active laws, `<35%` DSTI pass, cleared readiness gates |
| **Warn / Tightened / Watch** | `#A84A06` / `#FEF4DC` | `#F5A524` / `rgba(245,165,36,0.14)` | Tightened caps (`45%` DSTI), `35%–45%` watch zone, `DEPOSIT GATE (CPCV)`, `7.5% Non-Res IMT` |
| **Risk / Exceeded / Alert** | `#B51919` / `#FEE4E4` | `#FF616D` / `rgba(255,97,109,0.14)` | `>45%` DSTI breach, unguarded deposit exposure |
| **Info / Promulgated / Legalization** | `#0A47A9` / `#EEF4FC` | `#4DA3FF` / `rgba(77,163,255,0.14)` | Promulgated legislation (`OE 2027`), Hague Apostilles, EU context |

---

## 3. Typography, Tonal Cadence & Alignment Rails

- **Families (100% Self-Hosted):** Pure geometric sans + monospace everywhere — **`Inter Variable`** (`@fontsource-variable/inter`) + **`JetBrains Mono`** (`@fontsource/jetbrains-mono`) bundled locally via Vite/Astro with **zero external Google Fonts CDN requests**.
- **Tonal Headline Cadence (`base.css`):**
  - Standalone `h1`/`h2` render bold (`700`, tight `-0.032em` / `-0.026em` tracking).
  - Headlines containing `<em>` emphasis shift base weight to crisp `500` medium while `<em>` renders `700` bold with a subtle architectural `2px` underline (`var(--border-strong)`, `5px` offset)—creating immediate visual rhythm without introducing decorative colors or serif collisions.
- **Monochrome Architectural Eyebrows:**
  - `.eyebrow` is always neutral `JetBrains Mono` (`0.71rem`, `600`, `0.085em` tracking, `var(--ink-muted)`). Static eyebrows are **never** styled in link blue (`--accent`).
  - Major hero, page-header, and section-head eyebrows carry a signature `12px × 2px` solid ink datum rule (`::before`).
- **Alignment Rail:**
  - Global container max-width: `1160px` (`--container-max`).
  - **Flush-left rule:** `.container.page-header__inner` stays `max-width: var(--container-max)` so every inner page headline aligns on the exact vertical left edge (`x`) as the tools, tables, and diagrams below.

---

## 4. Component Grammar & Brand Artifacts

1. **Global Masthead (`.site-header` in `Header.astro`):**
   - Solid Jet-Black (`#000000`) with white wordmark, `3px` active nav states with bottom `2px` white indicator rule, and `Dark`/`Light` theme toggle.
   - Footer wordmark remains theme-aware via `.site-footer .brand-wordmark*`.
2. **Global SignalBar (`.signal-bar` in `SignalBar.astro`):**
   - `48px` single-row strip directly below the masthead; sharp `3px` dark telemetry badges (`#111419`) reserved exclusively for this bar; suppressed via `showSignalBar={false}` on calm editorial/trust routes (`/about/`, `/contact/`, `/legal/`).
3. **Editorial Figure Grammar (`FIG. 01` + `.fig-source`):**
   - Every data visualization (`/pulse/`, `/framework/`, `/planner/`) carries a mono bordered figure badge (`FIG. 01`, `FIG. 02`, `FIG. 03`), clean `2px`/`4px` architectural bar/node geometry, CSS-variable dark-mode safety, and a bottom hairline `.fig-source` attribution bar.
4. **Principal Desk Colophons (`/about/` & Briefings):**
   - `/about/` anchors human accountability with `.principal-card` (pure `NUNO PASSOS` wordmark header, Portugal base ledger, Market Thesis, Today vs. Post-Registration scope matrix, plain-English multi-bank ICV model, and signed Principal Charter).
   - Every briefing concludes with `.briefing-signoff` (`Compiled & verified by Nuno Passos · Portugal Desk`).
   - Machine feeds (`JSON · RSS · llms.txt`) sit discreetly in the bottom `.footer-colophon-links` bar rather than the human navigation column.
5. **Executive A4 PDF Scenario Memorandum (`src/styles/print.css` + `/planner/`):**
   - Printing from `/planner/` on either Tab 1 (Cash-to-Close) or Tab 2 (Readiness Diagnostic / Visa-First), in Light or Dark mode, forces crisp light-paper tokens and outputs an institutional A4 Memorandum with pure `NUNO PASSOS` wordmark masthead, dynamic scenario Reference ID (`NP-2027-ML-400K-70LTV` / `NP-2027-READY-*`), 4-column input recap strip, outputs, and statutory basis colophon.
6. **Per-Page & Per-Briefing Editorial OG Cards (`scripts/generate-og-cards.ts`):**
   - Run `npm run generate:og` whenever Live Rules (`pulse.json`) or Briefing titles change to regenerate `public/og-card.png` and all `public/og/*.png` (`1200×630`) cards with self-hosted `Inter Variable` + `JetBrains Mono`.

---

## 5. Quality & Verification Checklist (Run Before Every Deploy)

1. `npm run audit:content -- --strict` — Zero schema errors, zero missed legislative rollovers, and all Pulse items + Briefings within their verification cadences.
2. `npm run test:math` — All deterministic Portuguese tax (2026/2027 IMT, Stamp Duty), BdP 45% DSTI stress-test, edge-case, and readiness assertions pass.
3. `npm run check` (`npx astro check`) — `0 errors, 0 warnings, 0 hints`.
4. `npm run build` — All static routes, `/llms.txt`, `/pulse.json`, `/rss.xml`, per-page OG images, and sitemap build cleanly.
5. **Visual, Privacy & A11y QA:** Verify Desktop (`1440×900`) Light & Dark, A4 Print preview, Mobile (`390×844`) with `0px` horizontal overflow, zero third-party font/tracker requests, valid ARIA roles, and zero console errors.
