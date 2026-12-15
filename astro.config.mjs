import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://nunopassos.eu',
  trailingSlash: 'always',
  integrations: [sitemap()],
});
