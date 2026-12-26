import fs from 'node:fs';
import path from 'node:path';
import { siteConfig } from '../src/config/site.ts';
import { YEAR_METADATA } from '../src/data/taxRules.ts';

/**
 * Automated Content, Rollover & Epistemic Freshness Auditor
 *
 * Exit codes:
 *   0 — All schema, rollover, freshness, and link checks passed.
 *   2 — Actionable audit findings detected (schema error, rollover due, stale item, or dead link in --strict).
 *   1 — Unexpected script / runtime failure (must never be masked by CI).
 */

interface PulseItem {
  id: string;
  label: string;
  value: string;
  summary: string;
  status: string;
  authority: string;
  authorityTier?: 'statute-regulator' | 'market-practice';
  sourceUrl?: string;
  verifiedDate?: string;
  reviewCadenceDays?: number;
  effectiveDate?: string;
}

interface PulseChangelogEntry {
  date: string;
  title: string;
  summary: string;
  status: string;
  effectiveDate?: string;
}

interface PulseData {
  snapshotDate: string;
  items: PulseItem[];
  changelog?: PulseChangelogEntry[];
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
const linkErrors: string[] = [];
const linkWarnings: string[] = [];

// 1. Audit src/data/pulse.json & cross-file snapshot sync
const pulsePath = path.join(rootDir, 'src/data/pulse.json');
const pulseData = JSON.parse(fs.readFileSync(pulsePath, 'utf8')) as PulseData;

if (siteConfig.dataSnapshotDate !== pulseData.snapshotDate) {
  schemaErrors.push(
    `Snapshot mismatch: site.ts dataSnapshotDate (${siteConfig.dataSnapshotDate}) !== pulse.json snapshotDate (${pulseData.snapshotDate})`,
  );
}

const oe2027Pulse = pulseData.items.find((i) => i.id === 'oe2027-imt-brackets');
const oe2027PromulgatedOrInForce = Boolean(
  oe2027Pulse && /Promulgated|In Force/i.test(oe2027Pulse.status),
);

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

  if (
    item.effectiveDate &&
    item.effectiveDate <= todayIso &&
    /^In Force/i.test(item.status) &&
    /\b(pending promulgation|awaiting promulgation|upcoming)\b/i.test(
      `${item.status} ${item.value} ${item.summary}`,
    )
  ) {
    rolloverAlerts.push(
      `Pulse \`${item.id}\` (${item.label}): marked "${item.status}" with past effectiveDate ${item.effectiveDate}, yet copy still mentions pending/upcoming transition.`,
    );
  }
}

// 1b. Audit pulse.json changelog
for (const entry of pulseData.changelog ?? []) {
  if (/Pending/i.test(entry.status)) {
    rolloverAlerts.push(
      `Changelog "${entry.title}" (${entry.date}): status is still "${entry.status}" — verify whether enacted/promulgated.`,
    );
  }
  if (
    entry.effectiveDate &&
    entry.effectiveDate <= todayIso &&
    /Promulgated|Upcoming|Pending/i.test(entry.status)
  ) {
    rolloverAlerts.push(
      `Changelog "${entry.title}": effectiveDate ${entry.effectiveDate} reached while status is "${entry.status}".`,
    );
  }
  if (
    todayIso >= '2027-01-01' &&
    /OE 2027|2027/i.test(entry.title) &&
    /Promulgated|Upcoming/i.test(entry.status)
  ) {
    rolloverAlerts.push(
      `Changelog "${entry.title}": 2027 started while status is still "${entry.status}" — confirm Diário da República publication & flip to In Force.`,
    );
  }
}

// 1c. Audit src/data/taxRules.ts 2027 rollover metadata
if (
  todayIso >= '2027-01-01' &&
  /Promulgated|Pending|Upcoming/i.test(YEAR_METADATA['2027'].statusLabel)
) {
  rolloverAlerts.push(
    `taxRules.ts YEAR_METADATA['2027']: 2027 has started while statusLabel is still "${YEAR_METADATA['2027'].statusLabel}" — confirm DR publication and update default year / statusLabel.`,
  );
}

// 2. Audit src/content/briefings/*.md (CRLF-safe)
const briefingsDir = path.join(rootDir, 'src/content/briefings');
const briefingFiles = fs
  .readdirSync(briefingsDir)
  .filter((f) => f.endsWith('.md'))
  .sort();

const briefingSourceUrls: string[] = [];

for (const file of briefingFiles) {
  const raw = fs.readFileSync(path.join(briefingsDir, file), 'utf8');
  const fmMatch = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!fmMatch) {
    schemaErrors.push(`briefings/${file}: missing YAML frontmatter`);
    continue;
  }
  const fm = fmMatch[1];
  const updatedMatch = fm.match(/^updatedDate:\s*"?(\d{4}-\d{2}-\d{2})"?/m);
  const cadenceMatch = fm.match(/^reviewCadenceDays:\s*(\d+)/m);
  const titleMatch = fm.match(/^title:\s*"?([^"\r\n]+)"?/m);
  const statusMatch = fm.match(/^statusBadge:\s*"?([^"\r\n]+)"?/m);
  const scopeMatch = fm.match(/^authorityScope:\s*"?([^"\r\n]+)"?/m);

  if (!updatedMatch) {
    schemaErrors.push(`briefings/${file}: missing updatedDate`);
    continue;
  }
  if (!scopeMatch || (scopeMatch[1] !== 'statute-regulator' && scopeMatch[1] !== 'mixed')) {
    schemaErrors.push(`briefings/${file}: missing or invalid authorityScope`);
  }
  const updatedDate = updatedMatch[1];
  const cadence = cadenceMatch ? Number(cadenceMatch[1]) : 90;
  if (cadence <= 0) {
    schemaErrors.push(`briefings/${file}: reviewCadenceDays must be > 0`);
  }

  const ageDays = daysBetween(updatedDate, todayIso);
  if (ageDays > cadence) {
    staleAlerts.push(
      `Briefing \`${file}\` (${titleMatch?.[1] ?? file}): updated ${updatedDate} (${ageDays}d old > ${cadence}d cadence)`,
    );
  }

  const statusBadge = statusMatch?.[1] ?? '';
  if (oe2027PromulgatedOrInForce && /OE 2027 Pending/i.test(statusBadge)) {
    rolloverAlerts.push(
      `Briefing \`${file}\`: statusBadge is "${statusBadge}" while OE 2027 is already "${oe2027Pulse?.status}".`,
    );
  }
  if (todayIso >= '2027-01-01' && /OE 2027 (Pending|Promulgated)/i.test(statusBadge)) {
    rolloverAlerts.push(
      `Briefing \`${file}\`: 2027 started while statusBadge is still "${statusBadge}" — confirm DR publication & flip to In Force.`,
    );
  }

  for (const m of fm.matchAll(/^\s+url:\s*"?(https:\/\/[^"\s\r\n]+)"?/gm)) {
    briefingSourceUrls.push(m[1]);
  }
}

// 3. Optional primary source link check (HEAD with GET fallback for 403/405/400/501)
async function verifyLinks() {
  const uniqueUrls = Array.from(
    new Set([
      ...pulseData.items.map((i) => i.sourceUrl).filter((u): u is string => Boolean(u)),
      ...briefingSourceUrls,
    ]),
  );

  const headers = {
    'User-Agent': 'nunopassos-eu-content-audit/1.1 (+https://nunopassos.eu)',
    Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  };

  for (const url of uniqueUrls) {
    try {
      let res = await fetch(url, {
        method: 'HEAD',
        redirect: 'follow',
        headers,
        signal: AbortSignal.timeout(10000),
      });

      if ([400, 403, 405, 501].includes(res.status)) {
        res = await fetch(url, {
          method: 'GET',
          redirect: 'follow',
          headers: { ...headers, Range: 'bytes=0-1024' },
          signal: AbortSignal.timeout(10000),
        });
        await res.body?.cancel();
      }

      if (res.status === 404 || res.status === 410) {
        linkErrors.push(`HTTP ${res.status} (Dead link): ${url}`);
      } else if (res.status >= 400) {
        linkWarnings.push(`HTTP ${res.status}: ${url}`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      linkErrors.push(`Unreachable (${msg}): ${url}`);
    }
  }
}

if (checkLinks) {
  await verifyLinks();
}

const hasActionItems =
  schemaErrors.length > 0 ||
  rolloverAlerts.length > 0 ||
  staleAlerts.length > 0 ||
  (checkLinks && linkErrors.length > 0);

if (markdownMode) {
  const lines: string[] = [
    `## Automated Content & Epistemic Freshness Audit (${todayIso})`,
    ``,
    `- **Pulse Snapshot:** \`${pulseData.snapshotDate}\` (${pulseData.items.length} indicators · ${(pulseData.changelog ?? []).length} changelog entries)`,
    `- **Briefings Audited:** ${briefingFiles.length}`,
    `- **Tax Rules 2027 Status:** \`${YEAR_METADATA['2027'].statusLabel}\``,
    `- **Schema Errors:** ${schemaErrors.length} | **Rollovers Due:** ${rolloverAlerts.length} | **Stale Items:** ${staleAlerts.length} | **Dead Links:** ${linkErrors.length}`,
    ``,
  ];

  if (schemaErrors.length > 0) {
    lines.push(`### Schema Errors`, ...schemaErrors.map((e) => `- [ ] ${e}`), ``);
  }
  if (rolloverAlerts.length > 0) {
    lines.push(`### Effective-Date & Legislative Rollovers Due`, ...rolloverAlerts.map((e) => `- [ ] ${e}`), ``);
  }
  if (staleAlerts.length > 0) {
    lines.push(`### Stale Content Due for Primary-Source Review`, ...staleAlerts.map((e) => `- [ ] ${e}`), ``);
  }
  if (linkErrors.length > 0) {
    lines.push(`### Dead or Unreachable Primary Source Links`, ...linkErrors.map((e) => `- [ ] ${e}`), ``);
  }
  if (linkWarnings.length > 0) {
    lines.push(`### Primary Source Link Warnings (Bot-Protected / Non-200)`, ...linkWarnings.map((e) => `- ${e}`), ``);
  }
  if (!hasActionItems) {
    lines.push(
      `All ${pulseData.items.length} Pulse indicators, ${briefingFiles.length} Briefings, \`site.ts\`, and \`taxRules.ts\` are within their verification cadences and have valid epistemic provenance.`,
    );
  }
  console.log(lines.join('\n'));
} else {
  console.log(
    `Content Audit (${todayIso}): ${pulseData.items.length} Pulse items, ${briefingFiles.length} Briefings | ` +
      `Errors: ${schemaErrors.length}, Rollovers: ${rolloverAlerts.length}, Stale: ${staleAlerts.length}, Dead Links: ${linkErrors.length}`,
  );
  for (const e of schemaErrors) console.error(`  [SCHEMA] ${e}`);
  for (const e of rolloverAlerts) console.warn(`  [ROLLOVER] ${e}`);
  for (const e of staleAlerts) console.warn(`  [STALE] ${e}`);
  for (const e of linkErrors) console.error(`  [LINK-ERR] ${e}`);
  for (const e of linkWarnings) console.warn(`  [LINK-WARN] ${e}`);
}

if (schemaErrors.length > 0 || (strictMode && hasActionItems)) {
  process.exit(2);
}
