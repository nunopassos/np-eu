import { getCollection } from 'astro:content';
import type { APIRoute } from 'astro';
import { siteConfig } from '../config/site';
import pulseData from '../data/pulse.json';

export const GET: APIRoute = async () => {
  const briefings = (await getCollection('briefings')).sort(
    (a, b) => a.data.order - b.data.order,
  );

  const origin = siteConfig.brand.siteUrl.replace(/\/$/, '');
  const tierLabel = (tier?: string) =>
    tier === 'market-practice' ? 'Market Practice' : 'Law / Regulator';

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
        ? 'PRE-REGISTRATION MODE — Banco de Portugal credit intermediation registration (DL 81-C/2017) in progress; real estate brokerage handled strictly via independent IMPIC-licensed AMI partners (Lei 15/2013). Educational reference & private on-device tools only; no credit intermediation (DL 81-C/2017), licensed real estate brokerage (Lei 15/2013), insurance distribution (Lei 7/2019), or legal acts (Lei 10/2024).'
        : `REGISTERED ACTIVE — BdP ${siteConfig.regulatory.creditCategory}${siteConfig.regulatory.creditCategory === 'ICV' ? ' (non-exclusive multi-bank, bank-remunerated, €0 borrower fee)' : ''} Reg. ${siteConfig.regulatory.bdpRegistrationNumber}`
    }`,
    `Verified Snapshot Date: ${pulseData.snapshotDate}`,
    `Source Verification Standard: Every indicator explicitly separates Law / Regulator (primary statute or supervisory measure) from Market Practice (observed Portuguese bank and branch norms).`,
    '',
    '## Core Routes',
    `- [Home](${origin}/): Live statutory benchmarks, 45-second Sequencing Diagnostic, curated reference guides, and Principal alignment standards`,
    `- [Live Rules & Market Benchmarks](${origin}/pulse/): ${pulseData.items.length} verified indicators (ECB/Euribor, BdP Rec. 1/2026 DSTI, DL 97/2026 & Circular 40131/2026 IMT, OE 2027 promulgated rules, visa & property insurance statutes, EU horizon) + dated legislative changelog`,
    `- [Step-by-Step Playbook](${origin}/framework/): Origin-to-Closing Sequence map + 4 chapters (First Calls & All-In Costs, Day-Zero Rails & Paperwork, Mortgage Underwriting & Insurance, Deposit Traps, Property Checks, EU Context & Expanded Portugal-to-International Terms Key)`,
    `- [Cash & Readiness Planner](${origin}/planner/): Private on-device 2026/2027 IMT, appraisal-gap, calibrated 45% DSTI stress-test + max-loan reverse solver, Visa-First (D7/D8) household runway mode, shareable scenario links, A4 Memorandum print export, and 4-gate readiness check`,
    `- [Cross-Border Guides](${origin}/briefings/): ${briefings.length} primary-source reference guides covering Day-Zero banking, mortgages, apostilles, IMT, licensing & deposits, lifecycle tax, and health/property/life insurance`,
    `- [Principal & Standards](${origin}/about/): Nuno Passos Principal Dossier, Today vs. Post-Registration scope clarity, plain-English multi-bank ICV model, zero lead resale commitment, and regulated boundaries`,
    `- [Contact](${origin}/contact/): Direct private email inquiry to Nuno Passos (zero third-party form processors; copy-first brief builder; never send sensitive documents)`,
    `- [Legal, AML & GDPR (RGPD) Charter](${origin}/legal/): Statutory disclosures, GDPR (RGPD) + Lei 58/2019 + Lei 83/2017 AML retention, EU AI Act (Reg. (EU) 2024/1689), and official supervisory source links`,
    '',
    '## Machine-Readable Feeds',
    `- [Structured Pulse JSON](${origin}/pulse.json)`,
    `- [Briefings RSS Feed](${origin}/rss.xml)`,
    `- [XML Sitemap](${origin}/sitemap-index.xml)`,
    '',
    '## Briefings Index',
    ...briefings.map((b) => {
      const updatedIso = b.data.updatedDate.toISOString().slice(0, 10);
      const scope =
        b.data.authorityScope === 'statute-regulator'
          ? 'Law / Regulator'
          : 'Law + Market Practice';
      return `- [${b.data.title}](${origin}/briefings/${b.id}/) (${b.data.category} · ${b.data.statusBadge} · ${scope} · Updated ${updatedIso}): ${b.data.summary}`;
    }),
    '',
    '## Live Verified Snapshot Highlights',
    ...pulseData.items.map(
      (item) =>
        `- **${item.label}**: ${item.value} [${tierLabel(item.authorityTier)} · ${item.status} · Verified ${item.verifiedDate} · ${item.citation}] (${item.sourceUrl})`,
    ),
    '',
  ];

  return new Response(lines.join('\n'), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
};
