// /thanks and /get, in the browser. Nothing here decides anything: api/download.ts checks every payment with Dodo.
// This only reads the payment id Dodo put in the address, builds the Download link from it, and explains errors.

const PAYMENT_ID = /^pay_[A-Za-z0-9]{6,64}$/;
const params = () => new URLSearchParams(location.search);
const link = (id: string) => `/api/download?payment_id=${encodeURIComponent(id)}`;

/** /thanks?payment_id=…&status=…: point the Download button at this payment and show the id to keep. */
export function initThanks() {
  const q = params();
  const id = (q.get('payment_id') ?? '').trim();
  const status = q.get('status') ?? '';
  const valid = PAYMENT_ID.test(id);
  const failed = valid && status !== '' && status !== 'succeeded';
  document.querySelectorAll<HTMLElement>('[data-when]').forEach((el) => {
    const when = el.dataset.when;
    el.hidden = !((when === 'paid' && valid && !failed) || (when === 'failed' && failed) || (when === 'missing' && !valid));
  });
  if (!valid) return;
  document.querySelectorAll<HTMLAnchorElement>('a[data-paid-download]').forEach((a) => { a.href = link(id); });
  document.querySelectorAll<HTMLElement>('[data-payment-id]').forEach((el) => { el.textContent = id; });
  document.querySelectorAll<HTMLButtonElement>('[data-copy-id]').forEach((b) => {
    b.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(id); b.textContent = 'Copied'; } catch { b.textContent = 'Select and copy'; }
      window.setTimeout(() => { b.textContent = 'Copy'; }, 1600);
    });
  });
}

const REASONS: Record<string, string> = {
  'bad-id': 'That doesn’t look like a payment ID. It starts with pay_ and is in your receipt email from Dodo Payments.',
  'not-found': 'No payment with that ID. Check that you copied the whole ID from your receipt, starting with pay_.',
  pending: 'This payment hasn’t gone through yet. Try again in a minute.',
  'not-paid': 'This payment didn’t go through, so there is nothing to download. You haven’t been charged for it.',
  'wrong-product': 'That payment ID is for another product.',
  refunded: 'This purchase was refunded, so it no longer downloads.',
  disputed: 'This payment is disputed, so it doesn’t download while that is open.',
  blocked: 'This payment ID has been turned off. If that’s a mistake, reply to your receipt email.',
  unavailable: 'Downloads aren’t working right now. Please try again in a few minutes.',
};

/** /get?error=…&payment_id=…: refill the field and say what went wrong. */
export function initGet() {
  const q = params();
  const input = document.querySelector<HTMLInputElement>('input[name="payment_id"]');
  const msg = document.querySelector<HTMLElement>('[data-error]');
  const id = q.get('payment_id');
  if (input && id) input.value = id;
  const reason = q.get('error');
  if (msg && reason) {
    msg.textContent = REASONS[reason] ?? REASONS.unavailable;
    msg.hidden = false;
    input?.setAttribute('aria-invalid', 'true');
    input?.focus();
  }
  input?.addEventListener('input', () => { input.value = input.value.trim(); });
  // Open the download as a plain navigation, not a form submission: /api/download answers with a redirect to GitHub's
  // file host, and the CSP's form-action would block a form that ends up there. (vercel.json also allows those hosts,
  // so the form still works with scripts off.)
  const form = input?.form;
  form?.addEventListener('submit', (e) => {
    if (!form.checkValidity()) return;
    e.preventDefault();
    location.href = link(input!.value.trim());
  });
}
