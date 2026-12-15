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
        ? 'PRE-REGISTRATION MODE — Regulatory registrations in progress. Educational intelligence & browser-local tools only; no credit intermediation (DL 81-C/2017), licensed real estate brokerage (Lei 15/2013), insurance distribution (Lei 7/2019), or legal acts (Lei 10/2024).'
        : `REGISTERED ACTIVE — BdP ${siteConfig.regulatory.creditCategory} Reg. ${siteConfig.regulatory.bdpRegistrationNumber}`
    }`,
    `Verified Snapshot Date: ${pulseData.snapshotDate}`,
    '',
    '## Core Routes',
    `- [Home](${origin}/): Live statutory benchmarks, 45-second interactive Route Finder, curated briefings, and alignment standards`,
    `- [Portugal Cross-Border Pulse](${origin}/pulse/): 21 live statutory indicators (ECB/Euribor, 45% DSTI, DL 97/2026 & Circular 40131/2026 IMT, 2027 budget status, insurance rules, EU horizon) + dated statutory changelog`,
    `- [Execution Framework](${origin}/framework/): Dual-Track Origin-to-Portugal Swimlane + 4 chapters (Day-Zero & Paperwork, Financing & Insurance, Closing & Ownership, EU Context & 14-Term Portugal-to-International Translation Key)`,
    `- [Cash & Readiness Planner](${origin}/planner/): Deterministic 100% browser-local 2026/2027 IMT, appraisal-gap, calibrated 45% DSTI gauge, shareable scenario URLs, and 4-gate pre-deposit readiness check`,
    `- [Briefings Archive](${origin}/briefings/): 7 statute-cited guides covering Day-Zero banking, mortgages, apostilles, IMT, licensing & deposits, lifecycle tax, and health/property/life insurance`,
    `- [About](${origin}/about/): Client standards, zero lead resale, and regulated boundaries`,
    `- [Contact](${origin}/contact/): Direct private inquiry (never upload sensitive documents)`,
    `- [Legal, AML & RGPD Charter](${origin}/legal/): Statutory disclosures, RGPD + Lei 58/2019 + Lei 83/2017 AML retention, EU AI Act (Reg. 2026/1744), and official supervisory source links`,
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
