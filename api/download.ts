// The paid download.  GET /api/download?payment_id=pay_…
//
// 1. Asks Dodo Payments whether that payment succeeded, is for Shotlight, and wasn't refunded or disputed.
// 2. Asks GitHub for the latest release of the private repo that holds the .dmg.
// 3. Redirects to GitHub's signed link for that file (it works for a few minutes only).
// Nothing in the URL is trusted: a typed-in ?status=succeeded gets nothing. Nothing is stored.
// Anything that goes wrong sends the person to /get with a reason, never to an error page.
//
// Vercel › Settings › Environment variables:
//   DODO_API_KEY            Dodo › Developer › API keys (dodo_test_… or dodo_live_…, matching the mode)
//   DODO_PRODUCT_ID         the product id (pdt_…), also used by the site's Buy buttons (or PUBLIC_DODO_PRODUCT_ID)
//   DODO_MODE               "test" or "live" (or PUBLIC_DODO_MODE)
//   GITHUB_DIST_TOKEN       fine-grained token, Contents: read, on the private repo only
//   GITHUB_DIST_REPO        optional, default AMAN123956/shotlight-dist
//   BLOCKED_PAYMENTS        optional, comma-separated payment ids to turn off (a leaked link)

import { checkId, checkPayment, pickDmg, dodoMode } from './_lib/dodo.mjs';

const env = () => {
  const e = process.env;
  return {
    key: e.DODO_API_KEY ?? '',
    product: (e.DODO_PRODUCT_ID || e.PUBLIC_DODO_PRODUCT_ID || '').trim(),
    dodo: dodoMode(e.DODO_MODE || e.PUBLIC_DODO_MODE) === 'live' ? 'https://live.dodopayments.com' : 'https://test.dodopayments.com',
    token: e.GITHUB_DIST_TOKEN ?? '',
    repo: e.GITHUB_DIST_REPO || 'AMAN123956/shotlight-dist',
    blocked: (e.BLOCKED_PAYMENTS ?? '').split(',').map((s) => s.trim()).filter(Boolean),
  };
};

/** One line in Vercel's logs when a download fails on our side: the step and the HTTP status. No keys, no full id. */
const why = (step: string, detail: unknown, id = '') => console.error(`download failed: ${step} ${detail} (payment …${id.slice(-4)})`);

const headers = { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' };

/** Back to /get with a reason the page explains (and the id, so the field stays filled). */
function back(request: Request, reason: string, id = '') {
  const url = new URL('/get', request.url);
  url.searchParams.set('error', reason);
  if (id) url.searchParams.set('payment_id', id);
  return new Response(null, { status: 303, headers: { ...headers, Location: url.toString() } });
}

async function payment(cfg: ReturnType<typeof env>, id: string): Promise<unknown | 'not-found' | 'unavailable'> {
  const res = await fetch(`${cfg.dodo}/payments/${encodeURIComponent(id)}`, {
    headers: { Authorization: `Bearer ${cfg.key}`, Accept: 'application/json' },
  });
  if (res.status === 404 || res.status === 400 || res.status === 422) return 'not-found';
  if (!res.ok) { why('dodo', `${res.status} ${(await res.text()).slice(0, 200)}`, id); return 'unavailable'; }
  return res.json();
}

async function latestDmgUrl(cfg: ReturnType<typeof env>): Promise<string | null> {
  const gh = { Authorization: `Bearer ${cfg.token}`, 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'shotlight-website' };
  const rel = await fetch(`https://api.github.com/repos/${cfg.repo}/releases/latest`, { headers: { ...gh, Accept: 'application/vnd.github+json' } });
  if (!rel.ok) { why('github-release', `${rel.status} ${cfg.repo}`); return null; }
  const asset = pickDmg(await rel.json());
  if (!asset) { why('github-release', 'no .dmg asset in the latest release'); return null; }
  // Asking for the bytes answers with a redirect to a short-lived signed URL; hand that one to the browser.
  const file = await fetch(`https://api.github.com/repos/${cfg.repo}/releases/assets/${asset.id}`, {
    headers: { ...gh, Accept: 'application/octet-stream' },
    redirect: 'manual',
  });
  const location = file.headers.get('location');
  if (!location) why('github-asset', file.status);
  return location;
}

export async function GET(request: Request) {
  const cfg = env();
  const id = (new URL(request.url).searchParams.get('payment_id') ?? '').trim();

  const idProblem = checkId(id, cfg.blocked);
  if (idProblem) return back(request, idProblem, idProblem === 'bad-id' ? id : '');
  if (!cfg.key || !cfg.product || !cfg.token) {
    why('config', `missing ${[!cfg.key && 'DODO_API_KEY', !cfg.product && 'DODO_PRODUCT_ID', !cfg.token && 'GITHUB_DIST_TOKEN'].filter(Boolean).join(', ')}`, id);
    return back(request, 'unavailable', id);
  }

  try {
    const p = await payment(cfg, id);
    if (p === 'not-found') return back(request, 'not-found', id);
    if (p === 'unavailable') return back(request, 'unavailable', id);
    const verdict = checkPayment(p, cfg.product);
    if (!verdict.ok) return back(request, verdict.reason, id);

    const url = await latestDmgUrl(cfg);
    if (!url) return back(request, 'unavailable', id);
    return new Response(null, { status: 302, headers: { ...headers, Location: url } });
  } catch (err) {
    why('exception', err instanceof Error ? err.message : String(err), id);
    return back(request, 'unavailable', id);
  }
}
