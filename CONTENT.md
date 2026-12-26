# CONTENT.md — `nunopassos.eu` Content & Live Data Control Sheet

> **Purpose:** Human-readable dashboard for monitoring and editing live data, regulatory status, tax rules, and editorial briefings on `nunopassos.eu`. You can edit the source files directly—or jot plain-English changes here and ask to *"sync the site to `CONTENT.md`"*.

---

## 1. Where Every Piece of Content & Data Lives

| Domain | Authoritative File | What It Automatically Updates | Guardrail / Test |
| :--- | :--- | :--- | :--- |
| **Registration Mode & Brand Config** | `src/config/site.ts` | Header, Footer regulatory disclosure, Contact/Legal banners, `dataSnapshotDate` | `npx astro check` + `npm run audit:content` |
| **Live Rates, Caps & 21 Statutory Rules** | `src/data/pulse.json` | Top `SignalBar`, `/pulse/`, `/pulse.json`, `/llms.txt`, Home Hero rail | `npm run audit:content -- --strict` |
| **2026 / 2027 IMT Brackets & BdP 45% Cap** | `src/data/taxRules.ts` | `/planner/` deterministic engine (`src/lib/plannerEngine.ts`) | `npm run test:math` |
| **7 Deep-Dive Briefings** | `src/content/briefings/01..07.md` | `/briefings/`, individual articles, `/rss.xml`, `/llms.txt`, Homepage featured 3 | Content schema (`src/content.config.ts`) + `audit:content` |
| **Homepage `Latest Rules` Rail** | `src/pages/index.astro` | Right-hand dated rail in Homepage Hero (`4` headline milestones; Euribor pulled live from `pulse.json`) | Manual review on major law changes |
| **Legal Sources & Regulatory Charter** | `src/pages/legal/index.astro` | `/legal/` statutory fences, RGPD Art. 13 & Section 6 official supervisory links | Compliance review |

---

## 2. Current Snapshot & Active Registration Status

- **Last Verified Snapshot:** `2026-12-25`
- **Compliance Mode (`src/config/site.ts`):** `pre-registration`
  - **Credit Intermediation (Banco de Portugal · DL 81-C/2017):** *In progress*
  - **Real Estate Mediation (IMPIC · Lei 15/2013):** *In progress*
  - **Insurance Distribution (ASF · Lei 7/2019):** *In progress*
  - **Legal Acts Boundary (Lei 10/2024):** *Always informational only — never legal representation*

> **Milestone Switch:** When Banco de Portugal / IMPIC / ASF registrations are finalized, update `mode: 'registered'` and fill in `regulatory` fields in `src/config/site.ts`. Header (`PT / EU Reference` → `PT / EU Advisory`), Footer, Legal (`Art. 53.º DL 81-C/2017`), and Contact consent disclosures will automatically flip to registered statutory disclosures.

---

## 3. Live Figures Watchlist (Review Cadence)

### Monthly / Policy-Meeting Watch (`src/data/pulse.json`)
| Indicator (`pulse.json` ID) | Current Value | Source Authority | Next Check Trigger |
| :--- | :--- | :--- | :--- |
| `ecb-dfr` (ECB Deposit Rate) | `2.75%` *(eff. 23 Dec 2026)* | European Central Bank | Next ECB Governing Council decision: **4 Feb 2027** |
| `euribor-benchmarks` (3M / 6M / 12M) | `2.948% / 3.156% / 3.368%` | EMMI Daily Fixings (23 Dec 2026) | Weekly (`reviewCadenceDays: 7`) or after ECB move |
| `euro-inflation` (Euro HICP) | `3.7% y/y` *(Nov final)* | Eurostat (17 Dec 2026) | Next flash estimate: **6 Jan 2027** |

### Event-Driven Legislation Watch (`src/data/pulse.json` + `src/data/taxRules.ts`)
| Indicator / Rule | Current Status | What Changes Next |
| :--- | :--- | :--- |
| `oe2027-imt-brackets` (**OE 2027 Art. 65.º**) | `Promulgated · 1 Jan 2027` (`+2.3%`, promulgated 23 Dec 2026) | Flip status to `In Force` and default Planner to `2027` on **1 Jan 2027** once DR publication occurs; monitor Constitutional Court *fiscalização sucessiva* on 2nd-home *mais-valias* & `Art. 106.º n.º 1` (10% moderate-rent IRS revocation) |
| `early-repayment` (0% Variable Fee Cap) | `Promulgated · 1 Jan 2027` | Flip status to `In Force` on **1 Jan 2027** |
| `visa-d7-d8-thresholds` (Mainland RMMG `€970`) | `In Force` (2026 `€920`) · 2027 Cabinet decree 16 Dec | Confirm DR publication & flip primary figures to `€970 / €3,880` on **1 Jan 2027** |
| `non-resident-imt` (`DL 97/2026` + `Circ. 40131/2026`) | `In Force` (`7.5%` flat + exemptions) | Monitor AT circulars or parliamentary/constitutional amendments |
| `bdp-dsti-cap` (`Rec. n.º 1/2026`) | `In Force` (`45%` net income, `+1.5 pp` shock) | Monitor Banco de Portugal macroprudential updates |
| `mortgage-tied-insurance` (`DL 79/2026` & `Lei 14/2026`) | `In Force` (2026 pathology grid & credit life rules) | Monitor ASF updates to the *Grelha de Referência de Patologias* |
| `eu-amler-2027` (EU AMLR €10k Cash Cap) | `Upcoming` (`10 July 2027`) | Flip to `In Force` in July 2027 |

---

## 4. Published Briefings Inventory (`src/content/briefings/`)

1. `01-day-zero-nif-and-portuguese-bank-account.md` — NIF, `Aviso BdP 1/2022 Art. 25.º` vs. branch KYC, `cheque bancário`, SPIN + VoP, Revolut PT50
2. `02-pre-approval-vs-binding-fine.md` — Simulation vs. Approval FINE (`Art. 13.º n.º 5`), 7-day cooling-off, BdP 45% DSTI, parallel bank rules
3. `03-dual-jurisdiction-paperwork-apostille-translations.md` — EU Reg. 2016/1191, `Art. 44.º`/`172.º CN`, `Portaria 452/2026/1` dual-track apostilles, bank-specific policies
4. `04-non-resident-imt-and-real-cash-to-close.md` — DL 97/2026 7.5% flat IMT, Circular 40131/2026, Stamp Duty (`Verbas 1.1/17.1`), OE 2027 Promulgated
5. `05-post-simplex-licensing-and-escrow-reality.md` — CPCV without escrow, `EOA Art. 101.º`, `Art. 410.º n.º 3 CC`, CMVM PAI appraisal
6. `06-lifecycle-mais-valias-aimi-rental-succession.md` — *Mais-Valias* (`DL 212/2026`), AIMI, rental IRS + OE 2027 TC referral, real estate gift `0.8%` `Verba 1.1` vs. `CIS Art. 6.º al. e)`, Brussels IV
7. `07-insurance-health-property-and-mortgage-life.md` — Condo fire (`Art. 1429.º CC`), `DL 72/2008 Art. 134.º`, `DL 74-A/2017 Art. 11.º`, `DL 79/2026` & `Lei 14/2026`, `Reg. 810/2009` vs. Type D, SNS/S1

---

## 5. Pending Content / Data Notes (Edit Here Anytime)

Use this scratchpad to note upcoming updates, then ask to sync the site:

- **1 Jan 2027 rollover checklist:** Flip `OE 2027` (`oe2027-imt-brackets`, `early-repayment`), `DL 234/2026`, `Portaria 452/2026/1`, and `2027 RMMG` (`€970`) to `In Force` upon DR publication; set Planner default tax year to `2027`; refresh `euribor-benchmarks`.
- **Automated watch:** Weekly GitHub Actions audit (`.github/workflows/content-audit.yml`) runs every Monday at 07:00 UTC (`npm run audit:content`).
