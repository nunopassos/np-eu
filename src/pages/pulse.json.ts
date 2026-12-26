import type { APIRoute } from 'astro';
import { siteConfig } from '../config/site';
import pulseData from '../data/pulse.json';

export const GET: APIRoute = async () => {
  const origin = siteConfig.brand.siteUrl.replace(/\/$/, '');
  const payload = {
    schemaVersion: '1.1',
    source: `${origin}/`,
    complianceMode: siteConfig.mode,
    disclaimer:
      siteConfig.mode === 'pre-registration'
        ? `Informational reference only (pre-registration mode). Not licensed credit intermediation (DL 81-C/2017), real estate brokerage (Lei 15/2013), insurance mediation (Lei 7/2019), or legal/tax advice (Lei 10/2024). See ${origin}/legal/.`
        : `Informational market & statutory snapshot. Regulated activity disclosures apply; see ${origin}/legal/.`,
    counts: {
      indicators: pulseData.items.length,
      changelog: pulseData.changelog.length,
    },
    ...pulseData,
  };

  return new Response(JSON.stringify(payload, null, 2), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
};
