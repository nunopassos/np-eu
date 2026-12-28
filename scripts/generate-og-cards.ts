import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { siteConfig } from '../src/config/site.ts';

interface PulseItem {
  id: string;
  label: string;
  value: string;
  status: string;
}

interface PulseData {
  snapshotDate: string;
  items: PulseItem[];
}

interface CardSpec {
  outPath: string;
  eyebrow: string;
  title: string;
  lead: string;
  metrics: Array<{ k: string; v: string; s: string; dot: 'warn' | 'ok' | 'info' | 'ink' }>;
}

const rootDir = process.cwd();
const pulsePath = path.join(rootDir, 'src/data/pulse.json');
const pulseData = JSON.parse(fs.readFileSync(pulsePath, 'utf8')) as PulseData;
const byId = new Map(pulseData.items.map((i) => [i.id, i]));

const ecbRate = byId.get('ecb-dfr')?.value ?? '2.75%';
const eur6m = (byId.get('euribor-benchmarks')?.value ?? '2.948% / 3.156% / 3.368%').split('/')[1]?.trim() ?? '3.156%';
const dstiCap = byId.get('bdp-dsti-cap')?.value.match(/\d+%/)?.[0] ?? '45%';
const nonResImt = byId.get('non-resident-imt')?.value.match(/[\d.]+%/)?.[0] ?? '7.5%';

const isPreReg = siteConfig.mode === 'pre-registration';
const mastheadSub = isPreReg ? 'PT / EU Reference' : 'PT / EU Advisory';

const interFontUrl = `file://${path.join(
  rootDir,
  'node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2',
)}`;
const mono500Url = `file://${path.join(
  rootDir,
  'node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-500-normal.woff2',
)}`;
const mono700Url = `file://${path.join(
  rootDir,
  'node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-700-normal.woff2',
)}`;

function esc(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildHtml(spec: CardSpec): string {
  const titleSize = spec.title.length > 74 ? 40 : spec.title.length > 52 ? 46 : 52;
  const cols = spec.metrics.length;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<style>
  @font-face {
    font-family: 'Inter Variable';
    src: url('${interFontUrl}') format('woff2');
    font-weight: 100 900;
    font-style: normal;
  }
  @font-face {
    font-family: 'JetBrains Mono';
    src: url('${mono500Url}') format('woff2');
    font-weight: 500;
    font-style: normal;
  }
  @font-face {
    font-family: 'JetBrains Mono';
    src: url('${mono700Url}') format('woff2');
    font-weight: 700;
    font-style: normal;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1200px;
    height: 630px;
    overflow: hidden;
    background: #FFFFFF;
    color: #0B0E13;
    font-family: 'Inter Variable', -apple-system, sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  .canvas {
    width: 1200px;
    height: 630px;
    display: flex;
    flex-direction: column;
    background: #FFFFFF;
  }
  .masthead {
    height: 76px;
    background: #090B0E;
    padding: 0 56px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    border-bottom: 1px solid #1F242D;
  }
  .wordmark {
    display: flex;
    align-items: center;
    gap: 15px;
  }
  .seal {
    width: 34px;
    height: 34px;
    border-radius: 2px;
    border: 1px solid rgba(255,255,255,0.28);
    background: #12161E;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-family: 'JetBrains Mono', monospace;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.06em;
    color: #FFFFFF;
  }
  .wordmark-name {
    color: #FFFFFF;
    font-size: 19px;
    font-weight: 700;
    letter-spacing: 0.14em;
    text-transform: uppercase;
  }
  .wordmark-rule {
    width: 1px;
    height: 18px;
    background: rgba(255, 255, 255, 0.28);
  }
  .wordmark-sub {
    color: #9CA5B1;
    font-family: 'JetBrains Mono', monospace;
    font-size: 12.5px;
    font-weight: 500;
    letter-spacing: 0.1em;
    text-transform: uppercase;
  }
  .domain-tag {
    color: #E5E9F0;
    font-family: 'JetBrains Mono', monospace;
    font-size: 12.5px;
    font-weight: 500;
    letter-spacing: 0.08em;
    padding: 6px 12px;
    border: 1px solid #2A313D;
    border-radius: 3px;
    background: #12161E;
  }
  .main {
    flex: 1;
    padding: 44px 56px 38px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .eyebrow {
    display: inline-flex;
    align-items: center;
    gap: 12px;
    font-family: 'JetBrains Mono', monospace;
    font-size: 13px;
    font-weight: 700;
    letter-spacing: 0.09em;
    text-transform: uppercase;
    color: #586270;
  }
  .eyebrow-bar {
    width: 16px;
    height: 2px;
    background: #0B0E13;
  }
  .headline {
    margin-top: 18px;
    font-size: ${titleSize}px;
    font-weight: 700;
    line-height: 1.09;
    letter-spacing: -0.03em;
    color: #0B0E13;
    max-width: 1020px;
  }
  .lead {
    margin-top: 18px;
    font-size: 20px;
    font-weight: 400;
    line-height: 1.48;
    color: #434C59;
    max-width: 960px;
  }
  .metrics {
    display: grid;
    grid-template-columns: repeat(${cols}, 1fr);
    border: 1px solid #C8CFD9;
    border-radius: 4px;
    background: #F6F7F9;
    overflow: hidden;
  }
  .metric {
    padding: 18px 20px;
    border-right: 1px solid #C8CFD9;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .metric:last-child { border-right: none; }
  .metric-k {
    font-family: 'JetBrains Mono', monospace;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: #586270;
    display: flex;
    align-items: center;
    gap: 7px;
  }
  .dot { width: 7px; height: 7px; border-radius: 50%; flex-shrink: 0; }
  .dot-warn { background: #A84A06; }
  .dot-ok { background: #006B47; }
  .dot-info { background: #0A47A9; }
  .dot-ink { background: #0B0E13; }
  .metric-v {
    font-size: 20px;
    font-weight: 700;
    letter-spacing: -0.02em;
    color: #0B0E13;
    font-variant-numeric: tabular-nums;
  }
  .metric-s {
    font-family: 'JetBrains Mono', monospace;
    font-size: 11px;
    color: #434C59;
  }
</style>
</head>
<body>
  <div class="canvas">
    <header class="masthead">
      <div class="wordmark">
        <span class="seal">N|P</span>
        <span class="wordmark-name">${esc(siteConfig.brand.name)}</span>
        <span class="wordmark-rule"></span>
        <span class="wordmark-sub">${esc(mastheadSub)}</span>
      </div>
      <div class="domain-tag">${esc(siteConfig.brand.domain)}</div>
    </header>
    <main class="main">
      <div>
        <div class="eyebrow">
          <span class="eyebrow-bar"></span>
          <span>${esc(spec.eyebrow)}</span>
        </div>
        <h1 class="headline">${esc(spec.title)}</h1>
        <p class="lead">${esc(spec.lead)}</p>
      </div>
      <section class="metrics">
        ${spec.metrics
          .map(
            (m) => `<div class="metric">
          <div class="metric-k"><span class="dot dot-${m.dot}"></span>${esc(m.k)}</div>
          <div class="metric-v">${esc(m.v)}</div>
          <div class="metric-s">${esc(m.s)}</div>
        </div>`,
          )
          .join('\n        ')}
      </section>
    </main>
  </div>
</body>
</html>`;
}

const specs: CardSpec[] = [
  {
    outPath: path.join(rootDir, 'public/og-card.png'),
    eyebrow: `PORTUGAL HUB · EU CROSS-BORDER REFERENCE · VERIFIED ${pulseData.snapshotDate}`,
    title: 'Move to Portugal or buy property with clarity—before capital is at risk.',
    lead: 'Primary-source Portuguese & EU rules, private cash-to-close modeling, and clear Law vs. Market Practice sequencing for international buyers.',
    metrics: [
      { k: 'NON-RESIDENT IMT', v: `${nonResImt} Flat`, s: 'DL 97/2026 · 2y Refund Path', dot: 'warn' },
      { k: 'BDP DSTI CAP', v: `${dstiCap} Stressed`, s: 'Rec. 1/2026 · +1.5pp Shock', dot: 'ok' },
      { k: 'BINDING APPROVAL', v: '7-Day FINE', s: 'DL 74-A/2017 Art. 13.º', dot: 'info' },
      { k: 'SOURCE STANDARD', v: 'Law vs. Practice', s: 'Primary-Source Citations', dot: 'ink' },
    ],
  },
  {
    outPath: path.join(rootDir, 'public/og/pulse.png'),
    eyebrow: `REGULATORY PULSE · VERIFIED ${pulseData.snapshotDate}`,
    title: 'Portugal Cross-Border Pulse — Live Statutory & Market Benchmarks.',
    lead: `${pulseData.items.length} tracked indicators covering ECB & Euribor fixings, Banco de Portugal 45% stress caps, 2026/2027 IMT rules, and EU regulations.`,
    metrics: [
      { k: 'ECB DEPOSIT RATE', v: ecbRate, s: 'In Force · 23 Dec 2026', dot: 'warn' },
      { k: 'EURIBOR 6M FIXING', v: eur6m, s: 'PT Mortgage Anchor', dot: 'info' },
      { k: 'BDP DSTI CEILING', v: `${dstiCap} Max`, s: 'Rec. 1/2026 Active', dot: 'warn' },
      { k: 'OE 2027 IMT', v: '+2.3% Brackets', s: 'Promulgated · 1 Jan 2027', dot: 'info' },
    ],
  },
  {
    outPath: path.join(rootDir, 'public/og/framework.png'),
    eyebrow: 'PREPARATION ARCHITECTURE · 4 CHAPTERS',
    title: 'Cross-Border Preparation Framework — Origin to Closing Deed.',
    lead: 'Two parallel jurisdictions mapped cleanly before you pay a binding deposit: Day-Zero NIF & banking, mortgage ladder, title audit, and PT Terms Key.',
    metrics: [
      { k: 'CHAPTER 01', v: 'Day-Zero & Docs', s: 'NIF · Branch KYC · Apostille', dot: 'ink' },
      { k: 'CHAPTER 02', v: 'Credit & Cover', s: 'FINE Ladder · ASF Insurance', dot: 'info' },
      { k: 'CHAPTER 03', v: 'Closing & Tax', s: 'DL 108/2026 · Mais-Valias', dot: 'warn' },
      { k: 'CHAPTER 04', v: 'EU & Glossary', s: '14-Term PT Translation Key', dot: 'ok' },
    ],
  },
  {
    outPath: path.join(rootDir, 'public/og/planner.png'),
    eyebrow: 'PRIVATE ON-DEVICE MODEL · ZERO DATA UPLOADED',
    title: 'Portugal Cash-to-Close & Pre-Deposit Readiness Planner.',
    lead: 'Model 2026/2027 IMT transfer tax, low-appraisal equity gaps, 45% BdP stress tests, and 4-gate deposit readiness—with A4 PDF Memorandum export.',
    metrics: [
      { k: 'TRANSFER TAX', v: '2026 & 2027 IMT', s: 'DL 97/2026 + Circular 40131', dot: 'warn' },
      { k: 'CREDIT STRESS', v: `${dstiCap} BdP Cap`, s: '+1.5pp Variable Shock', dot: 'ok' },
      { k: 'PRIVACY', v: 'Zero Uploads', s: '100% On-Device Calculation', dot: 'info' },
      { k: 'CLIENT EXPORT', v: 'A4 PDF Memo', s: 'Shareable Scenario Brief', dot: 'ink' },
    ],
  },
  {
    outPath: path.join(rootDir, 'public/og/briefings.png'),
    eyebrow: 'REFERENCE ARCHIVE · BRIEFINGS 01–07',
    title: 'Cross-Border Briefings — Primary-Source Portugal & EU Dossiers.',
    lead: 'Seven monograph-grade guides separating Portuguese statutory law from observed bank-branch and notary practice across every stage of relocation.',
    metrics: [
      { k: '01 – 03', v: 'Setup & Credit', s: 'Banking · FINE · Apostilles', dot: 'ink' },
      { k: '04 – 05', v: 'Tax & Closing', s: '7.5% IMT · Simplex · Escrow', dot: 'warn' },
      { k: '06 – 07', v: 'Lifecycle', s: 'Mais-Valias · Wills · Cover', dot: 'info' },
      { k: 'VERIFIED', v: pulseData.snapshotDate, s: 'Direct Statutory Links', dot: 'ok' },
    ],
  },
  {
    outPath: path.join(rootDir, 'public/og/about.png'),
    eyebrow: 'PRINCIPAL & OPERATING STANDARDS · PORTUGAL DESK',
    title: 'Clear preparation for cross-border decisions that cannot afford guesswork.',
    lead: 'Compiled and maintained directly by Nuno Passos—direct accountability, zero lead resale, zero undisclosed kickbacks, and hard regulatory boundaries.',
    metrics: [
      { k: 'PRINCIPAL', v: 'Nuno Passos', s: 'Portugal Hub · EU Context', dot: 'ink' },
      { k: 'INDEPENDENCE', v: 'Zero Resale', s: 'No Lead Pools or Kickbacks', dot: 'ok' },
      { k: 'RIGOR', v: 'Law vs. Practice', s: 'Dated Primary Sources', dot: 'info' },
      { k: 'BOUNDARIES', v: '4 Statutes', s: 'BdP · IMPIC · ASF · OA', dot: 'warn' },
    ],
  },
  {
    outPath: path.join(rootDir, 'public/og/contact.png'),
    eyebrow: 'DIRECT PRINCIPAL DESK · PRIVATE INQUIRY',
    title: 'Share Your Situation Directly with Nuno Passos.',
    lead: 'Outline your origin corridor, financing vs. cash structure, and target timeline. Zero third-party form processors, zero document uploads, zero lead resale.',
    metrics: [
      { k: 'CHANNEL', v: 'Direct Email', s: siteConfig.contact.email, dot: 'ink' },
      { k: 'RESPONSE', v: '1–2 Bus. Days', s: 'Lisbon / WET–WEST', dot: 'ok' },
      { k: 'PRIVACY', v: 'No KYC Uploads', s: 'Orientation Scope Only', dot: 'info' },
      { k: 'DISCLOSURE', v: 'Clear Scope', s: 'Full Charter at /legal/', dot: 'warn' },
    ],
  },
  {
    outPath: path.join(rootDir, 'public/og/legal.png'),
    eyebrow: 'STATUTORY GOVERNANCE · RGPD · AML · EU AI ACT',
    title: 'Regulatory Disclosure, Data Privacy & AI Handling Charter.',
    lead: 'Complete transparency governing nunopassos.eu across DL 81-C/2017, Lei 15/2013, Lei 7/2019, Lei 10/2024, RGPD Art. 13, and Regulation (EU) 2024/1689.',
    metrics: [
      { k: 'CREDIT & RE', v: 'BdP · IMPIC', s: 'DL 81-C/2017 · Lei 15/2013', dot: 'warn' },
      { k: 'LEGAL & INS.', v: 'OA · ASF', s: 'Lei 10/2024 · Lei 7/2019', dot: 'info' },
      { k: 'PRIVACY', v: 'RGPD Art. 13', s: 'Zero Tracking Cookies', dot: 'ok' },
      { k: 'AI CHARTER', v: 'EU 2024/1689', s: 'Human Principal Review', dot: 'ink' },
    ],
  },
];

// Dynamically add all 7 Briefings from src/content/briefings/*.md
const briefingsDir = path.join(rootDir, 'src/content/briefings');
const briefingFiles = fs
  .readdirSync(briefingsDir)
  .filter((f) => f.endsWith('.md'))
  .sort();

const BRIEFING_BASIS_SHORT: Record<string, string> = {
  '01': 'Aviso BdP 1/2022',
  '02': 'DL 74-A/2017 · BdP 1/26',
  '03': 'Hague 1961 · EU 2016/1191',
  '04': 'DL 97/2026 · Circ. 40131',
  '05': 'DL 108/2026 · CC 410.º',
  '06': 'CIRS · Reg. EU 650/2012',
  '07': 'DL 74-A/17 · DL 79/2026',
};

for (const file of briefingFiles) {
  const slug = file.replace(/\.md$/, '');
  const raw = fs.readFileSync(path.join(briefingsDir, file), 'utf8');
  const fm = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? '';
  const getField = (key: string) => fm.match(new RegExp(`^${key}:\\s*"?([^"\\r\\n]+)"?`, 'm'))?.[1] ?? '';

  const order = getField('order').padStart(2, '0');
  const category = getField('category');
  const title = getField('title');
  const summary = getField('summary');
  const statusBadge = getField('statusBadge');
  const updatedDate = getField('updatedDate');
  const readingTime = getField('readingTime');
  const scope = getField('authorityScope') === 'statute-regulator' ? 'Law / Regulator' : 'Law + Practice';
  const basisLabel = BRIEFING_BASIS_SHORT[order] ?? 'Primary PT / EU Law';

  const statusDot: 'ok' | 'info' | 'warn' = statusBadge.includes('Promulgated')
    ? 'info'
    : statusBadge.includes('Pending')
      ? 'warn'
      : 'ok';

  specs.push({
    outPath: path.join(rootDir, 'public/og', `${slug}.png`),
    eyebrow: `BRIEFING ${order} · ${category.toUpperCase()}`,
    title,
    lead: summary,
    metrics: [
      { k: 'STATUS', v: statusBadge.replace('In Force + ', ''), s: `Updated ${updatedDate}`, dot: statusDot },
      { k: 'SOURCE SCOPE', v: scope, s: 'Primary-Source Cited', dot: 'ink' },
      { k: 'PRIMARY BASIS', v: basisLabel, s: readingTime, dot: 'info' },
      { k: 'COMPILED BY', v: siteConfig.brand.name, s: 'Portugal Desk', dot: 'ok' },
    ],
  });
}

fs.mkdirSync(path.join(rootDir, 'public/og'), { recursive: true });
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'np-og-'));

try {
  for (const spec of specs) {
    const htmlPath = path.join(tmpDir, `${path.basename(spec.outPath, '.png')}.html`);
    fs.writeFileSync(htmlPath, buildHtml(spec), 'utf8');
    execFileSync(
      'google-chrome',
      [
        '--headless=new',
        '--disable-gpu',
        '--no-sandbox',
        '--hide-scrollbars',
        '--window-size=1200,630',
        `--screenshot=${spec.outPath}`,
        `file://${htmlPath}`,
      ],
      { stdio: 'pipe' },
    );
    console.log(`Generated ${path.relative(rootDir, spec.outPath)}`);
  }
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}

console.log(`Done: ${specs.length} editorial Open Graph PNG cards generated.`);
