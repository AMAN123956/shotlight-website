// @ts-check
import fs from 'node:fs';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { dodoMode } from './api/_lib/dodo.mjs';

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
// DODO_MODE decides which checkout the Buy buttons open. A value that is neither test nor live would quietly mean test,
// so a production build stops and shows it (the mode is not a secret). The build log also says which one it used.
const rawMode = process.env.DODO_MODE || process.env.PUBLIC_DODO_MODE;
if (process.env.VERCEL_ENV === 'production' && dodoMode(rawMode) === null) {
  throw new Error(`DODO_MODE should be "live" or "test", but it is ${JSON.stringify(rawMode)}. Fix it in Vercel › Settings › Environment variables.`);
}
if (process.env.DODO_PRODUCT_ID || process.env.PUBLIC_DODO_PRODUCT_ID) console.log(`[shotlight] Dodo checkout: ${dodoMode(rawMode)} mode`);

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
