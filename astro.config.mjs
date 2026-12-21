// @ts-check
import fs from 'node:fs';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// The public URL (custom domain; shotlight.lol redirects to www). SITE_URL overrides it.
const site = process.env.SITE_URL ?? 'https://www.shotlight.lol';

// /guides and /compare are listed in the sitemap only once at least one entry is published (not a draft).
const entries = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.md')).map((f) => fs.readFileSync(`${dir}/${f}`, 'utf8')) : []);
const hasGuides = entries('./src/content/guides').some((t) => !/^draft:\s*true\s*$/m.test(t));
const hasCompare = entries('./src/content/compare').some((t) => /^draft:\s*false\s*$/m.test(t));

// The site sells the app (src/lib/sale.ts). A production build without a Dodo product would show a price but hand
// out the free download, so it stops here instead. Preview and local builds fall back to the free download.
if (process.env.VERCEL_ENV === 'production' && !(process.env.DODO_PRODUCT_ID || process.env.PUBLIC_DODO_PRODUCT_ID)) {
  throw new Error('DODO_PRODUCT_ID is not set: add it (and DODO_MODE, DODO_API_KEY, GITHUB_DIST_TOKEN) in Vercel › Settings › Environment variables.');
}

export default defineConfig({
  site,
  output: 'static',
  trailingSlash: 'never',
  build: { format: 'file' },
  integrations: [
    sitemap({
      filter: (page) => !(/\/guides$/.test(page) && !hasGuides) && !(/\/compare$/.test(page) && !hasCompare),
    }),
  ],
  devToolbar: { enabled: false },
  // Never inline scripts: the Content-Security-Policy in vercel.json only allows same-origin script files.
  vite: { build: { assetsInlineLimit: 0 } },
});
