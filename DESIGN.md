# DESIGN.md — `nunopassos.eu` Design System & Source of Truth

> **Purpose:** Single source of truth for visual design, hierarchy, interaction patterns, and brand/compliance guardrails across `nunopassos.eu`. Edit this file when evolving the system; all future UI and content work should follow these rules and mirror them in `src/styles/tokens.css`, `src/styles/base.css`, and `src/styles/components.css`.

---

## 1. Brand Identity & Non-Negotiable Guardrails

- **Positioning:** Independent Portugal (primary hub) & EU cross-border preparation for international buyers and relocators—mortgages, property due diligence, taxes, relocation sequencing, and insurance orientation.
- **Wordmark Only (No Logo Mark for Now):** Tracked uppercase geometric sans wordmark (`NUNO PASSOS` + subtle hairline divider + dynamic `PT / EU Reference` in pre-registration mode or `PT / EU Advisory` in registered mode; `PT / EU` in the footer). Favicon is plain typographic `NP` (`public/favicon.svg`); Open Graph social card (`public/og-card.png`, `1200×630`) follows the same monochrome Jet-Black masthead + hairline metric grammar.
- **Voice & Copy Rules:**
  - Plain English first; Portuguese statutory terms appear in parentheses only where helpful (e.g., *deposit contract (CPCV)*, *binding loan offer (FINE)*).
  - Calm, direct, verifiable, and client-focused. Never sensationalize or use fear-first clickbait.
  - **No surname wordplay** (never play on the word "Passos").
- **Compliance & Privacy Guardrails (`src/config/site.ts`):**
  - Controlled via `mode: 'pre-registration' | 'registered'`.
  - Preserve all four statutory boundaries: Credit (`DL 81-C/2017`), Real Estate (`Lei 15/2013`), Insurance (`Lei 7/2019`), and Legal Acts (`Lei 10/2024`).
  - Zero tracking cookies, zero third-party analytics, zero external font CDNs, zero embedded AI chatbot, and `<meta name="referrer" content="no-referrer" />`. Theme preference (`np-theme`) uses browser-local `localStorage`; optional Planner-to-Contact brief handoff uses ephemeral `sessionStorage` (`np_planner_brief`) cleared immediately upon load.

---

## 2. Color & Surface Architecture (Bloomberg / X / Revolut Monochrome)

Chrome, navigation, primary buttons, and editorial prose are **pure monochrome**. Color is rationed strictly for **semantic meaning** (live deltas, statutory status, and stress-test thresholds) and subtle interactive links.

### Surface & Ink Tokens (`src/styles/tokens.css`)

| Role | CSS Token | Light Mode (Default) | Dark Mode (`[data-theme="dark"]`) |
| :--- | :--- | :--- | :--- |
| Primary Canvas | `--bg-canvas` | `#FFFFFF` | `#000000` |
| Elevated Card / Surface | `--bg-surface` | `#FFFFFF` | `#15181E` |
| Alternating Section Band / Header Band | `--bg-subtle` | `#F2F4F7` | `#0D0F13` |
| Inset / Hover Surface | `--bg-inset` | `#E8ECF1` | `#1E222A` |
| Inverted Anchor Band / Hero KPI | `--bg-invert` | `#0F1419` (Header/Hero KPI: `#000000`) | `#15181E` (Alignment Band: `#11141A`) |
| Hairline Border | `--border` | `#E2E6EC` | `#252A33` |
| Strong Structural Border | `--border-strong` | `#CBD2DC` | `#373E4A` |
| Primary Ink | `--ink-primary` | `#0F1419` | `#F7F9F9` |
| Secondary Ink (Body / Decks) | `--ink-secondary` | `#4B5563` | `#9BA3AB` |
| Muted Ink (Metadata / Citations) | `--ink-muted` | `#596270` (WCAG AA 6.0:1) | `#8E96A0` (WCAG AA 6.8:1) |
| Primary Action Fill / Ink | `--btn-primary-bg` / `--btn-primary-ink` | `#0F1419` / `#FFFFFF` | `#FFFFFF` / `#0F1419` |
| Interactive Link & Focus Accent | `--accent` | `#0062CC` (WCAG AA 5.9:1) | `#1D9BF0` |

### Semantic Status Tokens (Strictly Reserved for Meaning — WCAG 2.1 AA)

| Meaning | Light FG / BG | Dark FG / BG | Typical Usage |
| :--- | :--- | :--- | :--- |
| **OK / In Force / Pass** | `#006E49` / `#E6F7F0` | `#00BA7C` / `rgba(0,186,124,0.14)` | Active laws, `<35%` DSTI pass, cleared readiness gates |
| **Warn / Tightened / Watch** | `#B45309` / `#FEF3C7` | `#F59E0B` / `rgba(245,158,11,0.15)` | Tightened caps (`45%` DSTI), `35%–45%` watch zone, `DEPOSIT GATE (CPCV)`, `7.5% Non-Res IMT` |
| **Risk / Exceeded / Alert** | `#B91C1C` / `#FEE2E2` | `#FF5C67` / `rgba(255,92,103,0.16)` | `>45%` DSTI breach, unguarded deposit exposure |
| **Info / Promulgated / Legalization** | `#0062CC` / `#EBF5FF` | `#1D9BF0` / `rgba(29,155,240,0.14)` | Promulgated legislation (`OE 2027`), Hague Apostilles, EU context |

### Page-Level Band Rhythm

- **Homepage (`/`):** `#000000` Masthead → `#FFFFFF` SignalBar → `#FFFFFF` Asymmetric Hero + Latest Rail → `#F2F4F7` Route Finder Band → `#FFFFFF` Editorial Briefings → `#0F1419` Alignment & Privacy Band → `#F2F4F7` Footer (`#000000` in Dark mode).
- **Inner Pages (`/planner/`, `/framework/`, `/pulse/`, `/briefings/`, `/about/`, `/contact/`, `/legal/`):** `#000000` Masthead → `#FFFFFF` SignalBar → `#F2F4F7` (`#0D0F13` dark) Page Header → `#FFFFFF` (`#000000` dark) Primary Workspace (with optional `#F2F4F7` diagram band on `/framework/`) → Footer.

---

## 3. Typography & Alignment Rails

- **Families (100% Self-Hosted):** Pure geometric sans everywhere — **`Inter Variable`** (`@fontsource-variable/inter` for `--font-display`, `--font-sans`) + **`JetBrains Mono`** (`@fontsource/jetbrains-mono` for `--font-mono`) bundled locally via Vite/Astro with **zero external Google Fonts CDN requests**. **No serif fonts.**
- **Scale & Weight:**
  - `h1`: `clamp(2.2rem, 4.2vw, 3.35rem)`, weight `700`, line-height `1.09–1.12`, tracking `-0.032em`.
  - `h2`: `clamp(1.55rem, 2.6vw, 2.15rem)`, weight `700`, tracking `-0.026em`.
  - `h3`: `1.1rem`, weight `600`, tracking `-0.014em`.
  - Micro-labels (`.eyebrow`, table headers, footer headings): `0.72–0.74rem`, `Inter Variable`, weight `600–700`, uppercase, tracking `0.06–0.08em`.
  - All financial figures, rates, and percentages use `font-variant-numeric: tabular-nums` (`.tabular`).
- **Alignment Rail:**
  - Global container max-width: `1160px` (`--container-max`).
  - **Flush-left rule:** `.container.page-header__inner` MUST stay `max-width: var(--container-max)` so every inner page headline aligns on the exact same vertical left edge (`x`) as the tools, tables, and diagrams below. Constrain only child `h1` / `p` elements to `68ch` for reading comfort.

---

## 4. Component Grammar & Visual Priority

1. **Global Masthead (`.site-header` in `Header.astro`):**
   - Always solid Jet-Black (`#000000`) with white wordmark, white/gray pill nav links, and `Dark`/`Light` theme toggle.
   - Wordmark white styles MUST remain scoped to `.site-header .brand-wordmark*` so the Footer wordmark stays theme-aware.
   - Below `520px`, hide `.brand-wordmark__rule` and `.brand-wordmark__sub` so `NUNO PASSOS`, `Dark`, and `Menu` fit on a single row with `0px` clipping or overflow.
2. **Global SignalBar (`.signal-bar` in `SignalBar.astro`):**
   - `48px` single-row strip directly below the masthead.
   - **Dark telemetry pills (`#14171A`, `30px` tall, `6px` radius) are reserved exclusively for this bar.** Do not stack secondary dark-pill bars inside pages.
   - Includes a left preset `<select>` (`Key Signals`, `Rates & Credit`, `Taxes & Rules`), right-edge fade mask (`::after` gradient), and desktop `< ›` scroll buttons (hidden on mobile in favor of touch swipe).
3. **Asymmetric 68:32 Homepage Hero (`.hero-split` in `src/pages/index.astro`):**
   - Left (`1.55fr`): Primary headline, deck, and pill CTAs.
   - Right (`0.85fr`, separated by a `1px` vertical hairline): Compact `Latest Rules` rail with left-aligned dated timestamps linking directly to `/pulse/`.
4. **Hairline Key-Value Context Strips (`.kv-strip`):**
   - Used in Briefings (`[id].astro`) and Framework chapters (`framework/index.astro`) to anchor governing rules and lead times using `1px` horizontal rules + `7px` semantic status dots—never competing with the global dark `SignalBar`.
5. **Planner Hierarchy (`src/pages/planner/index.astro`):**
   - Desktop (`>960px`): Left `#cash-form` is `position: sticky; top: 5.25rem;` to prevent empty bottom-left voids.
   - KPI Grid (`#kpi-grid`): **Tier 1** full-width `#000000` Hero KPI (`Total Cash-to-Close`, `grid-column: 1 / -1`) stacked cleanly over **Tier 2** two spacious side-by-side KPIs (`Effective Max Loan` + `BdP Stressed DSTI`).
6. **Buttons, Controls & Accordions:**
   - Primary/secondary buttons, theme toggle, badges, and preset buttons use full pill radii (`9999px`).
   - **All `<select>` controls globally** use `appearance: none` with a unified custom inline SVG chevron (`#0F1419` Light / `#F7F9F9` Dark) and generous right padding (`2.35rem` standard / `1.9rem` SignalBar).
   - Native `<details class="disclosure">` accordions use neutral monochrome surfaces and `var(--ink-primary)` summary text—no legacy blue-tinted boxes.
7. **Diagrams & Print:**
   - All inline SVGs (e.g., Framework Dual-Track Swimlane, Planner IMT Curve, Pulse Rate Stack) MUST use CSS custom properties (`var(--bg-surface)`, `var(--ink-primary)`, `var(--status-*)`, `var(--font-sans)`, `var(--font-mono)`) so Light and Dark modes stay equally legible.
   - `src/styles/print.css` resets `html[data-theme='dark']` tokens to light print values, hides navigation, `SignalBar`, `.pulse-toolbar`, `.mobile-kpi-bar`, forms, and controls, and protects data-viz cards with `break-inside: avoid` for clean A4 PDF scenario briefs even when printed from Dark Mode.

---

## 5. Quality & Verification Checklist (Run Before Every Deploy)

1. `npm run audit:content -- --strict` — Zero schema errors, zero missed legislative rollovers, and all Pulse items + Briefings within their verification cadences.
2. `npm run test:math` — All deterministic Portuguese tax (2026/2027 IMT, Stamp Duty), BdP 45% DSTI stress-test, edge-case, and readiness assertions pass.
3. `npm run check` (`npx astro check`) — `0 errors, 0 warnings, 0 hints`.
4. `npm run build` — All static routes, `/llms.txt`, `/pulse.json`, `/rss.xml`, and sitemap build cleanly.
5. **Visual, Privacy & A11y QA:** Verify Desktop (`1440×900`) in **both Light and Dark mode**, Dark-Mode Print preview, Mobile (`390×844`) with `0px` horizontal overflow, zero third-party font/tracker requests, flush-left header alignment, valid ARIA roles, and zero console errors.
