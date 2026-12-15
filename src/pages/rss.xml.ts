import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import type { APIContext } from 'astro';
import { siteConfig } from '../config/site';

export async function GET(context: APIContext) {
  const briefings = (await getCollection('briefings')).sort(
    (a, b) => a.data.order - b.data.order,
  );

  return rss({
    title: `${siteConfig.brand.name} — ${siteConfig.brand.domain} Briefings`,
    description: siteConfig.brand.tagline,
    site: context.site ?? siteConfig.brand.siteUrl,
    items: briefings.map((entry) => ({
      title: entry.data.title,
      pubDate: entry.data.publishedDate,
      description: entry.data.summary,
      link: `/briefings/${entry.id}/`,
      categories: [entry.data.category],
    })),
    customData: '<language>en</language>',
  });
}
