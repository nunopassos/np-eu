import fs from 'node:fs';
import path from 'node:path';

interface PulseItem {
  id: string;
  label: string;
  status: string;
  authority: string;
  authorityTier?: 'statute-regulator' | 'market-practice';
  sourceUrl?: string;
  verifiedDate?: string;
  reviewCadenceDays?: number;
  effectiveDate?: string;
}

interface PulseData {
  snapshotDate: string;
  items: PulseItem[];
}

const args = new Set(process.argv.slice(2));
const strictMode = args.has('--strict');
const markdownMode = args.has('--markdown');
const checkLinks = args.has('--check-links');

const rootDir = process.cwd();
const today = new Date();
const todayIso = today.toISOString().slice(0, 10);

function daysBetween(olderIso: string, newerIso: string): number {
  const t1 = Date.parse(`${olderIso}T00:00:00Z`);
  const t2 = Date.parse(`${newerIso}T00:00:00Z`);
  return Math.floor((t2 - t1) / (1000 * 60 * 60 * 24));
}

const schemaErrors: string[] = [];
const rolloverAlerts: string[] = [];
const staleAlerts: string[] = [];
const linkWarnings: string[] = [];

// 1. Audit src/data/pulse.json
const pulsePath = path.join(rootDir, 'src/data/pulse.json');
const pulseData = JSON.parse(fs.readFileSync(pulsePath, 'utf8')) as PulseData;

for (const item of pulseData.items) {
  if (item.authorityTier !== 'statute-regulator' && item.authorityTier !== 'market-practice') {
    schemaErrors.push(`pulse.json[${item.id}]: missing or invalid authorityTier`);
  }
  if (!item.sourceUrl || !item.sourceUrl.startsWith('https://')) {
    schemaErrors.push(`pulse.json[${item.id}]: missing or invalid https:// sourceUrl`);
  }
  if (!item.verifiedDate || !/^\d{4}-\d{2}-\d{2}$/.test(item.verifiedDate)) {
    schemaErrors.push(`pulse.json[${item.id}]: missing or invalid verifiedDate`);
    continue;
  }
  const cadence = item.reviewCadenceDays ?? 30;
  if (cadence <= 0) {
    schemaErrors.push(`pulse.json[${item.id}]: reviewCadenceDays must be > 0`);
  }

  const ageDays = daysBetween(item.verifiedDate, todayIso);
  if (ageDays > cadence) {
    staleAlerts.push(
      `Pulse \`${item.id}\` (${item.label} · ${item.authorityTier}): verified ${item.verifiedDate} (${ageDays}d old > ${cadence}d cadence) — ${item.sourceUrl}`,
    );
  }

  if (
    item.effectiveDate &&
    item.effectiveDate <= todayIso &&
    /Promulgated|Upcoming|Pending/i.test(item.status)
  ) {
    rolloverAlerts.push(
      `Pulse \`${item.id}\` (${item.label}): effectiveDate ${item.effectiveDate} reached while status is still "${item.status}" — flip to In Force and verify enacted text.`,
    );
  }
}

// 2. Audit src/content/briefings/*.md
const briefingsDir = path.join(rootDir, 'src/content/briefings');
const briefingFiles = fs
  .readdirSync(briefingsDir)
  .filter((f) => f.endsWith('.md'))
  .sort();

for (const file of briefingFiles) {
  const raw = fs.readFileSync(path.join(briefingsDir, file), 'utf8');
  const fmMatch = raw.match(/^---\n([\s\S]*?)\n---/);
  if (!fmMatch) {
    schemaErrors.push(`briefings/${file}: missing YAML frontmatter`);
    continue;
  }
  const fm = fmMatch[1];
  const updatedMatch = fm.match(/^updatedDate:\s*"?(\d{4}-\d{2}-\d{2})"?/m);
  const cadenceMatch = fm.match(/^reviewCadenceDays:\s*(\d+)/m);
  const titleMatch = fm.match(/^title:\s*"?([^"\n]+)"?/m);

  if (!updatedMatch) {
    schemaErrors.push(`briefings/${file}: missing updatedDate`);
    continue;
  }
  const updatedDate = updatedMatch[1];
  const cadence = cadenceMatch ? Number(cadenceMatch[1]) : 90;
  const ageDays = daysBetween(updatedDate, todayIso);
  if (ageDays > cadence) {
    staleAlerts.push(
      `Briefing \`${file}\` (${titleMatch?.[1] ?? file}): updated ${updatedDate} (${ageDays}d old > ${cadence}d cadence)`,
    );
  }
}

// 3. Optional primary source link check
async function verifyLinks() {
  const uniqueUrls = Array.from(
    new Set(pulseData.items.map((i) => i.sourceUrl).filter((u): u is string => Boolean(u))),
  );
  for (const url of uniqueUrls) {
    try {
      const res = await fetch(url, {
        method: 'HEAD',
        redirect: 'follow',
        signal: AbortSignal.timeout(8000),
      });
      if (res.status === 404 || res.status >= 500) {
        linkWarnings.push(`HTTP ${res.status}: ${url}`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      linkWarnings.push(`Unreachable (${msg}): ${url}`);
    }
  }
}

if (checkLinks) {
  await verifyLinks();
}

const hasActionItems =
  schemaErrors.length > 0 || rolloverAlerts.length > 0 || staleAlerts.length > 0;

if (markdownMode) {
  const lines: string[] = [
    `## Automated Content & Epistemic Freshness Audit (${todayIso})`,
    ``,
    `- **Pulse Snapshot:** \`${pulseData.snapshotDate}\` (${pulseData.items.length} indicators)`,
    `- **Briefings Audited:** ${briefingFiles.length}`,
    `- **Schema Errors:** ${schemaErrors.length} | **Effective-Date Rollovers:** ${rolloverAlerts.length} | **Stale Items:** ${staleAlerts.length}`,
    ``,
  ];

  if (schemaErrors.length > 0) {
    lines.push(`### Schema Errors`, ...schemaErrors.map((e) => `- [ ] ${e}`), ``);
  }
  if (rolloverAlerts.length > 0) {
    lines.push(`### Effective-Date Rollovers Due`, ...rolloverAlerts.map((e) => `- [ ] ${e}`), ``);
  }
  if (staleAlerts.length > 0) {
    lines.push(`### Stale Content Due for Primary-Source Review`, ...staleAlerts.map((e) => `- [ ] ${e}`), ``);
  }
  if (linkWarnings.length > 0) {
    lines.push(`### Primary Source Link Warnings`, ...linkWarnings.map((e) => `- ${e}`), ``);
  }
  if (!hasActionItems) {
    lines.push(`All ${pulseData.items.length} Pulse indicators and ${briefingFiles.length} Briefings are within their verification cadences and have valid epistemic provenance.`);
  }
  console.log(lines.join('\n'));
} else {
  console.log(
    `Content Audit (${todayIso}): ${pulseData.items.length} Pulse items, ${briefingFiles.length} Briefings | ` +
      `Errors: ${schemaErrors.length}, Rollovers: ${rolloverAlerts.length}, Stale: ${staleAlerts.length}`,
  );
  for (const e of schemaErrors) console.error(`  [SCHEMA] ${e}`);
  for (const e of rolloverAlerts) console.warn(`  [ROLLOVER] ${e}`);
  for (const e of staleAlerts) console.warn(`  [STALE] ${e}`);
  for (const e of linkWarnings) console.warn(`  [LINK] ${e}`);
}

if (schemaErrors.length > 0 || (strictMode && hasActionItems)) {
  process.exit(1);
}
