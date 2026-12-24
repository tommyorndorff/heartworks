import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://works.heartofthewoods.net',
  output: 'static',
  integrations: [sitemap()],
});
