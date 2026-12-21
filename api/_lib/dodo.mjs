// The checks behind /api/download, kept free of I/O so they can be tested (api/_lib/dodo.test.mjs).
// Files under api/_lib are not deployed as functions.
//
// Dodo "Get payment detail": GET https://{test|live}.dodopayments.com/payments/{payment_id}
//   status        succeeded | failed | cancelled | processing | requires_* | partially_captured*
//   product_cart  [{ product_id, quantity }]
//   refunds       [{ status: succeeded|failed|pending|review, is_partial }]
//   disputes      [{ dispute_status: dispute_opened|…|dispute_won|dispute_lost }]

export const PAYMENT_ID = /^pay_[A-Za-z0-9]{6,64}$/;

/** Disputes that mean the buyer is getting (or got) the money back. */
const BLOCKING_DISPUTES = new Set(['dispute_opened', 'dispute_challenged', 'dispute_accepted', 'dispute_lost']);
const PENDING = new Set(['processing', 'requires_customer_action', 'requires_merchant_action', 'requires_payment_method', 'requires_confirmation', 'requires_capture']);

/**
 * @param {string} id the payment id from the URL
 * @param {string[]} blocked payment ids turned off by hand (BLOCKED_PAYMENTS)
 * @returns {null | 'bad-id' | 'blocked'}
 */
export function checkId(id, blocked = []) {
  if (!PAYMENT_ID.test(id ?? '')) return 'bad-id';
  if (blocked.includes(id)) return 'blocked';
  return null;
}

/**
 * Decides whether a payment may download the app.
 * @param {any} p the payment JSON from Dodo
 * @param {string} productId our product's id
 * @returns {{ ok: true } | { ok: false, reason: 'pending' | 'not-paid' | 'wrong-product' | 'refunded' | 'disputed' }}
 */
export function checkPayment(p, productId) {
  if (!p || typeof p !== 'object') return { ok: false, reason: 'not-paid' };
  if (p.status !== 'succeeded') return { ok: false, reason: PENDING.has(p.status) ? 'pending' : 'not-paid' };
  const cart = Array.isArray(p.product_cart) ? p.product_cart : [];
  if (!cart.some((i) => i && i.product_id === productId && Number(i.quantity) > 0)) return { ok: false, reason: 'wrong-product' };
  const refunds = Array.isArray(p.refunds) ? p.refunds : [];
  if (refunds.some((r) => r && !r.is_partial && r.status !== 'failed')) return { ok: false, reason: 'refunded' };
  const disputes = Array.isArray(p.disputes) ? p.disputes : [];
  if (disputes.some((d) => d && BLOCKING_DISPUTES.has(d.dispute_status))) return { ok: false, reason: 'disputed' };
  return { ok: true };
}

/**
 * Picks the .dmg from a GitHub release: Shotlight.dmg if present, else the first .dmg.
 * @param {any} release GitHub's release JSON
 */
export function pickDmg(release) {
  const assets = Array.isArray(release?.assets) ? release.assets : [];
  return assets.find((a) => a?.name === 'Shotlight.dmg') ?? assets.find((a) => typeof a?.name === 'string' && a.name.endsWith('.dmg')) ?? null;
}

/**
 * DODO_MODE as typed in Vercel → 'live' | 'test', or null for something else. Forgiving about case, quotes and spaces
 * ("Live", " live", '"live"'), and an empty value means test. Shared by the site build and api/download.ts so both
 * always agree on which Dodo they talk to.
 * @param {string | undefined} raw
 * @returns {'live' | 'test' | null}
 */
export function dodoMode(raw) {
  const v = String(raw ?? '').trim().replace(/^["']+|["']+$/g, '').trim().toLowerCase();
  if (v === 'live' || v === 'production' || v === 'prod') return 'live';
  if (v === '' || v === 'test' || v === 'testing' || v === 'sandbox') return 'test';
  return null;
}
