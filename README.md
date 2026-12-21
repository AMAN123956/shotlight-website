<div align="center">

<img src=".github/assets/hero.svg" alt="The shotlight.lol landing page in a browser window, with a cursor clicking Download for Mac." width="100%">

<br>

[![Live](https://img.shields.io/website?url=https%3A%2F%2Fwww.shotlight.lol&style=flat-square&labelColor=0A0A0C&up_color=D4FF3F&up_message=online&label=www.shotlight.lol)](https://www.shotlight.lol)
[![Astro 7](https://img.shields.io/badge/Astro-7-0A0A0C?style=flat-square&logo=astro&logoColor=D4FF3F&labelColor=0A0A0C)](https://astro.build)
[![Vercel](https://img.shields.io/badge/deployed_on-Vercel-0A0A0C?style=flat-square&logo=vercel&logoColor=D4FF3F&labelColor=0A0A0C)](https://vercel.com)
[![Latest app version](https://img.shields.io/github/v/release/AMAN123956/shotlight-releases?style=flat-square&color=D4FF3F&labelColor=0A0A0C&label=app)](https://github.com/AMAN123956/shotlight-releases/releases/latest)

**[Visit the site](https://www.shotlight.lol)** · **[Downloads](https://github.com/AMAN123956/shotlight-releases)** · **[Changelog](https://www.shotlight.lol/changelog)**

</div>

---

The public site for [Shotlight](https://github.com/AMAN123956/shotlight-releases), the Mac app that names every
screenshot and finds it by the words inside. A static [Astro](https://astro.build) site, deployed on Vercel.

## Quick start

```bash
npm install
npm run dev       # http://localhost:4321
npm run build     # → dist/
npm run preview
```

## What the site shows

<img src=".github/assets/features.svg" alt="Six features: named on capture, found by any word, secrets stay secret, Tidy Up the old pile, folders that fill themselves, recordings you can search." width="100%">

The site uses the v3 design (`docs/design/website-v3.html` in the app repo): a near-white ground, ink text, one lime
accent, real app screenshots and a few drawn pieces of the (dark) app. The home page is static, so it stays fast and
needs no scripts to read.

| Page | What's on it |
|---|---|
| `/` | Landing: hero + film, what it does (3 rows), the feature bento, privacy, guides, pricing, FAQ |
| `/download` | Price and Buy button (or the free .dmg before Dodo is set up), SHA-256, the first-open steps |
| `/thanks` | Where Dodo sends a buyer: the Download button for that payment, the payment ID to keep, first-open steps |
| `/get` | Buyers enter the payment ID from their receipt and get the newest .dmg (every update) |
| `/terms` | What a purchase includes, updates, the refund window |
| `/guides`, `/guides/<slug>` | How-to guides from `src/content/guides/`. Hidden until a guide is published (see below) |
| `/compare`, `/compare/<slug>` | "Shotlight vs X" pages from `src/content/compare/`. Hidden until published |
| `/what-is-shotlight` | The plain definition page (what it does, who it is for, what it needs, price, FAQ) for readers and AI assistants |
| `/llms.txt` | A plain-text map of the site for AI assistants, built from the same data as the pages |
| `/changelog` | One entry per release, from `src/content/changelog/` |
| `/privacy` | What the app collects (nothing) and what the site measures (Clarity) |
| `/support` | Bug reports and contact |

## Rules

> [!IMPORTANT]
> **One third party: Microsoft Clarity** (visit analytics, disclosed on `/privacy`). No other external scripts,
> fonts or embeds. Fonts are self-hosted (`@fontsource/geist-sans`, `@fontsource/geist-mono`). `vercel.json` sets a
> Content-Security-Policy that allows same-origin resources plus Clarity's domains, and `astro.config.mjs` stops Vite
> from inlining scripts so the CSP holds.

> [!WARNING]
> **Don't advertise what isn't built.** Check `docs/PRODUCT.md` in the app repo before adding a feature to the copy.

- **Paid download (Dodo Payments).** Every Buy button is the `DownloadButton` component. With `DODO_PRODUCT_ID`
  set it is a plain link to Dodo's hosted checkout (`src/lib/sale.ts`); without one (local runs) it falls back to the
  free GitHub `.dmg`. A production build without a product ID fails on purpose (`astro.config.mjs`). The price lives in
  `src/data/pricing.json` and must match the Dodo product.
- **`api/download.ts` hands over the file.** It checks the payment with Dodo (succeeded, our product, not refunded or
  disputed), then redirects to GitHub's short-lived signed link for the latest `.dmg` in the private repo
  `shotlight-dist`. Nothing in the URL is trusted and nothing is stored. The checks are in `api/_lib/dodo.mjs`, tested
  with `npm test`.
- **The like button stays in the footer.** Buy me a coffee isn't linked while the app is paid.
- **Drafts.** A guide with `draft: true` shows in `npm run dev` only. It is left out of the build, the navigation and
  the sitemap until it is verified on a real Mac. Compare pages stay drafts until every cell has a source and a date.
- **Guide screenshots.** Put real captures in `public/guides/<slug>/` and reference them from the Markdown as `![What it shows](/guides/<slug>/name.png)`. Take them on a Mac with a scratch library (never your own), at 2x, and compress them (WebP or a small PNG). Give each image a descriptive alt text.
- **Core Web Vitals.** Check changes with Lighthouse against `npm run build` + `npm run preview`, not the dev server. Last run (mobile): performance 97 or higher, accessibility 100, SEO 100, LCP about 2.3 s, CLS under 0.02, TBT 0 ms.
- **Design source:** the website redesign canvas (Design system board). Tokens are in `src/styles/global.css`.

<details>
<summary><b>Analytics events</b></summary>

<br>

Analytics live in `src/lib/analytics.ts`. Clarity (project ID in that file) loads only on `www.shotlight.lol` /
`shotlight.lol`, never on localhost or Vercel preview deployments.

| To record | Do this |
|---|---|
| A click | Give the element `data-track="name"` |
| A Download button | Use `<DownloadButton where="...">`: it records `download_dmg` and tags `download_from` |
| A landing section | `data-section="name"` gives `view_<name>` events (and `demo_<name>` for buttons inside it) |
| Nav, footer, chapters, outbound links, FAQ answers | Recorded automatically |

The full event list is at the top of `analytics.ts`.

</details>

## Map

```
src/
├── pages/                index, download, guides, compare, privacy, verify, support, changelog, 404
├── components/home/      one component per home-page section
├── components/           DownloadButton, GuideCard, Icon, AppIcon, Logo
├── data/release.json     the current version shown on /download (written by the app's scripts/release.sh)
├── data/site.json        the guide byline (leave the name empty to show "Shotlight")
├── content/changelog/    one Markdown file per release
├── content/guides/       one Markdown file per guide (front matter: see src/content.config.ts)
├── content/compare/      one Markdown file per comparison
├── lib/                  analytics, links, download flow, content helpers
└── styles/global.css     tokens and motion
public/                   favicon, apple-touch-icon, og.png, robots.txt
```

## Selling: setup

Environment variables (Vercel › Settings › Environment variables, Production and Preview):

| Variable | What |
|---|---|
| `DODO_PRODUCT_ID` | Dodo › Products › the one-time product (`pdt_…`). Read at build time: redeploy after changing |
| `DODO_MODE` | `test` (uses `test.checkout.dodopayments.com`) or `live`. Read at build time too |
| `DODO_API_KEY` | Dodo › Developer › API keys, for the same mode. Secret |
| `GITHUB_DIST_TOKEN` | Fine-grained GitHub token, *Contents: read* on `AMAN123956/shotlight-dist` only. Secret |
| `GITHUB_DIST_REPO` | Optional, default `AMAN123956/shotlight-dist` |
| `BLOCKED_PAYMENTS` | Optional, comma-separated payment IDs to turn off (a leaked ID) |

Test cards (test mode): `4242 4242 4242 4242`, any future date, CVV 123. Declined: `4000 0000 0000 0002`. UPI: `success@upi`.

## Releasing a new app version

```mermaid
flowchart LR
    A["App repo<br/><code>scripts/release.sh X.Y.Z</code>"] --> B["GitHub Release<br/>shotlight-releases"]
    A --> C["<code>build/release-X.Y.Z.json</code>"]
    C --> D["<code>src/data/release.json</code>"]
    E["Release notes"] --> F["<code>src/content/changelog/X.Y.Z.md</code>"]
    D --> G["Push to main"]
    F --> G
    G --> H["Vercel deploys<br/>www.shotlight.lol"]

    classDef beam fill:#D4FF3F,stroke:#A9DA12,color:#0A0A0C
    classDef dark fill:#141418,stroke:#2A2A33,color:#F4F4F6
    class A,H beam
    class B,C,D,E,F,G dark
```

After `scripts/release.sh X.Y.Z` in the app repo has published the GitHub Release (the .dmg to the private `shotlight-dist`, the notes to the public `shotlight-releases`):

1. Copy `build/release-X.Y.Z.json` from the app repo to `src/data/release.json`.
2. Add `src/content/changelog/X.Y.Z.md` (front matter: `version`, `date`, `summary`; body: the release notes).
3. Commit and push. Vercel deploys `main`.

> [!NOTE]
> Buyers always get the newest release of `shotlight-dist` through `/api/download`, so nothing on the site needs
> editing for a new version except `release.json` and the changelog.

## Domain

https://www.shotlight.lol (Vercel; `shotlight.lol` redirects to `www`). The old `shotlight-website.vercel.app` and
`shotlight-sand.vercel.app` addresses redirect there (`vercel.json`). The URL is set in `astro.config.mjs` (`SITE_URL`
overrides it) and in the sitemap line of `public/robots.txt`.

<div align="center">
<br>
<sub>Part of <a href="https://www.shotlight.lol">Shotlight</a>: every screenshot, named and findable. Never leaves your Mac.</sub>
</div>
