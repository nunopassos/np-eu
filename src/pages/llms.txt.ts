import { getCollection } from 'astro:content';
import type { APIRoute } from 'astro';
import { siteConfig } from '../config/site';
import pulseData from '../data/pulse.json';

export const GET: APIRoute = async () => {
  const briefings = (await getCollection('briefings')).sort(
    (a, b) => a.data.order - b.data.order,
  );

  const origin = siteConfig.brand.siteUrl;

  const lines: string[] = [
    `# ${siteConfig.brand.name} — ${siteConfig.brand.domain}`,
    '',
    `> ${siteConfig.brand.tagline}`,
    '',
    `Primary Market Hub: ${siteConfig.brand.primaryHub}`,
    `Regulatory Scope: ${siteConfig.brand.scope}`,
    `Language: English (en)`,
    `Compliance Status: ${
      siteConfig.mode === 'pre-registration'
        ? 'PRE-REGISTRATION MODE — Regulatory registrations in progress. Educational intelligence & browser-local tools only; no personalized credit intermediation (DL 81-C/2017), licensed real estate brokerage (Lei 15/2013), or legal acts (Lei 10/2024).'
        : `REGISTERED ACTIVE — BdP ${siteConfig.regulatory.creditCategory} Reg. ${siteConfig.regulatory.bdpRegistrationNumber}`
    }`,
    `Verified Snapshot Date: ${pulseData.snapshotDate}`,
    '',
    '## Core Routes',
    `- [Home](${origin}/): Positioning, 4 cross-border failure modes, execution overview, and regulatory charter`,
    `- [Portugal Cross-Border Pulse](${origin}/pulse/): Live rates, BdP 45% DSTI, DL 97/2026 non-resident 7.5% IMT, OE 2027 status, Day-Zero onboarding, and EU regulatory horizon`,
    `- [Execution Framework](${origin}/framework/): Stage 0 Day-Zero NIF & Banking, 4-stage mortgage approval ladder, Apostilles & certified translations, EU vs PT legal matrix, pragmatic closing safeguards, and incentive governance`,
    `- [Cash & Readiness Planner](${origin}/planner/): Deterministic 100% browser-local 2026/2027 IMT, appraisal-gap, 45% DSTI stress test, and 4-gate pre-CPCV diagnostic`,
    `- [Briefings Archive](${origin}/briefings/): Ground-truth guides on Portugal cross-border mechanics`,
    `- [About & Accountability](${origin}/about/): Direct human advisory accountability and zero-kickback policy`,
    `- [Contact & Orientation](${origin}/contact/): Structured inquiry flow (never upload sensitive documents)`,
    `- [Legal, AML & RGPD Notice](${origin}/legal/): Dynamic regulatory disclosure, RGPD + Lei 58/2019 + Lei 83/2017 AML retention, AI Act & privacy charter`,
    '',
    '## Machine-Readable Feeds',
    `- [Structured Pulse JSON](${origin}/pulse.json)`,
    `- [Briefings RSS Feed](${origin}/rss.xml)`,
    `- [XML Sitemap](${origin}/sitemap-index.xml)`,
    '',
    '## Briefings Index',
    ...briefings.map(
      (b) =>
        `- [${b.data.title}](${origin}/briefings/${b.id}/) (${b.data.category} · ${b.data.statusBadge}): ${b.data.summary}`,
    ),
    '',
    '## Live Verified Snapshot Highlights',
    ...pulseData.items.map(
      (item) => `- **${item.label}**: ${item.value} [${item.status} · ${item.citation}]`,
    ),
    '',
  ];

  return new Response(lines.join('\n'), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
};
