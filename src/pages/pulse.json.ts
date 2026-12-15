import type { APIRoute } from 'astro';
import { siteConfig } from '../config/site';
import pulseData from '../data/pulse.json';

export const GET: APIRoute = async () => {
  const payload = {
    source: siteConfig.brand.siteUrl,
    complianceMode: siteConfig.mode,
    ...pulseData,
  };

  return new Response(JSON.stringify(payload, null, 2), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
};
