// Paid download through Dodo Payments (docs/website-v3-plan.md in the app repo).
//
// Every Buy button is a plain link to Dodo's hosted checkout: no script, no backend for the checkout itself.
// After paying, Dodo sends the buyer to /thanks?payment_id=…; the Download button there goes through
// api/download.ts, which checks the payment with Dodo and hands over the latest .dmg from a private repo.
//
// Set in Vercel (and in .env for local runs):
//   DODO_PRODUCT_ID  the product's id (pdt_…), from Dodo › Products. Not a secret.
//   DODO_MODE        "test" or "live". Test uses test.checkout.dodopayments.com.
// (PUBLIC_DODO_PRODUCT_ID / PUBLIC_DODO_MODE work too. Read at build time: redeploy after changing them.)
// Without a product id (a local run before Dodo is set up) the buttons fall back to the free GitHub download, so
// nothing breaks. astro.config.mjs refuses a production build without one.
import pricing from '../data/pricing.json';
import { DOWNLOAD_LATEST } from './links';
import { dodoMode } from '../../api/_lib/dodo.mjs';

const productId = (process.env.DODO_PRODUCT_ID || import.meta.env.PUBLIC_DODO_PRODUCT_ID || '').trim();
const live = dodoMode(process.env.DODO_MODE || import.meta.env.PUBLIC_DODO_MODE) === 'live';
const SITE = (import.meta.env.SITE ?? 'https://www.shotlight.lol').replace(/\/$/, '');
// A Vercel preview build sends the buyer back to that preview (its branch URL), so a test purchase can be tried before
// the branch reaches www.shotlight.lol. Production and local builds use SITE. (Build time only: this file never ships to
// the browser.)
const PREVIEW = process.env.VERCEL_ENV === 'preview' && process.env.VERCEL_BRANCH_URL ? `https://${process.env.VERCEL_BRANCH_URL}` : '';
const RETURN_TO = PREVIEW || SITE;

export const PRICE = pricing;
if (Math.abs(pricing.listAmount * (1 - pricing.discountPercent / 100) - pricing.amount) > 0.005) {
  throw new Error('src/data/pricing.json: amount must be listAmount minus discountPercent');
}
/** True when the Dodo product has a discount, so the list price is shown struck through next to the real one. */
export const DISCOUNTED = pricing.discountPercent > 0;
/** True once a Dodo product is configured: the site sells the app instead of linking the free download. */
export const SALE_ON = productId !== '';
export const THANKS_URL = `${RETURN_TO}/thanks`;

export const CHECKOUT_URL = SALE_ON
  ? `https://${live ? '' : 'test.'}checkout.dodopayments.com/buy/${encodeURIComponent(productId)}?quantity=1&redirect_url=${encodeURIComponent(THANKS_URL)}`
  : DOWNLOAD_LATEST;

/** Where a buyer's Download button points; the function checks the payment before anything is sent. */
export const downloadFor = (paymentId: string) => `/api/download?payment_id=${encodeURIComponent(paymentId)}`;
