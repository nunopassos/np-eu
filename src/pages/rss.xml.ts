import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import type { APIContext } from 'astro';
import { siteConfig } from '../config/site';

export async function GET(context: APIContext) {
  const briefings = (await getCollection('briefings')).sort(
    (a, b) =>
      b.data.updatedDate.getTime() - a.data.updatedDate.getTime() ||
      a.data.order - b.data.order,
  );

  const siteBase = (context.site?.toString() ?? siteConfig.brand.siteUrl).replace(/\/$/, '');

  return rss({
    title: `${siteConfig.brand.name} — ${siteConfig.brand.domain} Briefings`,
    description: siteConfig.brand.tagline,
    site: `${siteBase}/`,
    xmlns: {
      atom: 'http://www.w3.org/2005/Atom',
    },
    items: briefings.map((entry) => ({
      title: entry.data.title,
      pubDate: entry.data.updatedDate,
      description: entry.data.summary,
      link: `/briefings/${entry.id}/`,
      categories: [entry.data.category, entry.data.statusBadge],
    })),
    customData: `<language>en</language><atom:link href="${siteBase}/rss.xml" rel="self" type="application/rss+xml" />`,
  });
}
