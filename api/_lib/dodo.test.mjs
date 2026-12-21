// node --test api/_lib   (npm test)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkId, checkPayment, pickDmg, dodoMode } from './dodo.mjs';

const PRODUCT = 'pdt_shotlight';
const paid = (extra = {}) => ({ payment_id: 'pay_abc123XYZ', status: 'succeeded', product_cart: [{ product_id: PRODUCT, quantity: 1 }], refunds: [], disputes: [], ...extra });

test('a succeeded payment for our product downloads', () => {
  assert.deepEqual(checkPayment(paid(), PRODUCT), { ok: true });
});

test('ids: only pay_… ids reach Dodo, blocked ones never do', () => {
  assert.equal(checkId('pay_abc123XYZ'), null);
  assert.equal(checkId(''), 'bad-id');
  assert.equal(checkId('pay_../../etc'), 'bad-id');
  assert.equal(checkId('pdt_abc123'), 'bad-id');
  assert.equal(checkId(undefined), 'bad-id');
  assert.equal(checkId('pay_abc123XYZ', ['pay_abc123XYZ']), 'blocked');
});

test('failed, cancelled and in-progress payments do not download', () => {
  assert.deepEqual(checkPayment(paid({ status: 'failed' }), PRODUCT), { ok: false, reason: 'not-paid' });
  assert.deepEqual(checkPayment(paid({ status: 'cancelled' }), PRODUCT), { ok: false, reason: 'not-paid' });
  assert.deepEqual(checkPayment(paid({ status: 'processing' }), PRODUCT), { ok: false, reason: 'pending' });
  assert.deepEqual(checkPayment(paid({ status: null }), PRODUCT), { ok: false, reason: 'not-paid' });
  assert.deepEqual(checkPayment(null, PRODUCT), { ok: false, reason: 'not-paid' });
});

test('a payment for another product does not download', () => {
  assert.deepEqual(checkPayment(paid({ product_cart: [{ product_id: 'pdt_other', quantity: 1 }] }), PRODUCT), { ok: false, reason: 'wrong-product' });
  assert.deepEqual(checkPayment(paid({ product_cart: [{ product_id: PRODUCT, quantity: 0 }] }), PRODUCT), { ok: false, reason: 'wrong-product' });
  assert.deepEqual(checkPayment(paid({ product_cart: null }), PRODUCT), { ok: false, reason: 'wrong-product' });
});

test('a full refund stops the download, a partial or failed one does not', () => {
  assert.deepEqual(checkPayment(paid({ refunds: [{ status: 'succeeded', is_partial: false }] }), PRODUCT), { ok: false, reason: 'refunded' });
  assert.deepEqual(checkPayment(paid({ refunds: [{ status: 'pending', is_partial: false }] }), PRODUCT), { ok: false, reason: 'refunded' });
  assert.deepEqual(checkPayment(paid({ refunds: [{ status: 'failed', is_partial: false }] }), PRODUCT), { ok: true });
  assert.deepEqual(checkPayment(paid({ refunds: [{ status: 'succeeded', is_partial: true }] }), PRODUCT), { ok: true });
});

test('an open or lost dispute stops the download, a won one does not', () => {
  assert.deepEqual(checkPayment(paid({ disputes: [{ dispute_status: 'dispute_opened' }] }), PRODUCT), { ok: false, reason: 'disputed' });
  assert.deepEqual(checkPayment(paid({ disputes: [{ dispute_status: 'dispute_lost' }] }), PRODUCT), { ok: false, reason: 'disputed' });
  assert.deepEqual(checkPayment(paid({ disputes: [{ dispute_status: 'dispute_won' }] }), PRODUCT), { ok: true });
});

test('the release asset: Shotlight.dmg first, else any .dmg', () => {
  assert.equal(pickDmg({ assets: [{ name: 'Shotlight-1.0.0.dmg', id: 1 }, { name: 'Shotlight.dmg', id: 2 }] }).id, 2);
  assert.equal(pickDmg({ assets: [{ name: 'notes.txt', id: 1 }, { name: 'Shotlight-1.0.0.dmg', id: 3 }] }).id, 3);
  assert.equal(pickDmg({ assets: [] }), null);
  assert.equal(pickDmg(undefined), null);
});

test('DODO_MODE is read forgivingly, and odd values are reported', () => {
  for (const v of ['live', 'Live', ' LIVE ', '"live"', "'live'", 'production', 'prod']) assert.equal(dodoMode(v), 'live', v);
  for (const v of ['test', 'Test', '', undefined, 'sandbox']) assert.equal(dodoMode(v), 'test', String(v));
  for (const v of ['lvie', 'true', 'pdt_123']) assert.equal(dodoMode(v), null, v);
});
