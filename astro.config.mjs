import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import placeholderWarning from './src/integrations/placeholder-warning.mjs';

export default defineConfig({
  site: 'https://works.heartofthewoods.net',
  output: 'static',
  trailingSlash: 'ignore',
  integrations: [sitemap({ filter: (page) => !page.includes('/commissions/sent') }), placeholderWarning()],
});
